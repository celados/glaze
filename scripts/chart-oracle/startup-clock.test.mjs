import { chromium } from '@playwright/test'
import assert from 'node:assert/strict'
import { test } from 'node:test'

import { STARTUP_CLOCK } from './startup-clock.mjs'

// Exercise the native animation engine: a fake Animation implementation cannot reproduce
// the SSR-paint-to-hydration interval that caused the cached Gauge compensation.
test('startup clock holds SSR animations through delayed hydration, then releases one timeline', async () => {
	const browser = await chromium.launch({
		channel: 'chromium',
		args: ['--disable-gpu', '--disable-threaded-animation'],
	})
	try {
		const context = await browser.newContext()
		await context.addInitScript(STARTUP_CLOCK)
		const page = await context.newPage()
		await page.goto(
			'data:text/html,<style>@keyframes enter{from{opacity:0}to{opacity:1}}div{animation:enter 10s linear both}</style><div>SSR</div>',
		)
		// Simulated delayed hydration. The CSS animation already exists before JS samples it.
		await page.waitForTimeout(150)
		const result = await page.evaluate(async () => {
			const frame = () => new Promise(requestAnimationFrame)
			await frame()
			const animation = document.querySelector('div').getAnimations()[0]
			const frozen = {
				now: performance.now(),
				timeline: document.timeline.currentTime,
				frame: await frame(),
				start: animation.startTime,
				current: animation.currentTime,
			}
			animation.startTime = 100
			await frame()
			const future = {
				start: animation.startTime,
				current: animation.currentTime,
			}
			const paused = document.body.animate([{ opacity: 0 }, { opacity: 1 }], {
				duration: 1000,
				fill: 'both',
			})
			paused.pause()
			paused.currentTime = 250
			await frame()
			window.__releaseStartup()
			const released = {
				start: animation.startTime,
				timeline: document.timeline.currentTime,
				paused: paused.currentTime,
			}
			await frame()
			const time = await frame()
			const running = {
				frame: time,
				timeline: document.timeline.currentTime,
				start: animation.startTime,
				current: animation.currentTime,
				now: performance.now(),
				paused: paused.currentTime,
			}
			return { frozen, future, released, running }
		})
		assert.deepEqual(result.frozen, {
			now: 0,
			timeline: 0,
			frame: 0,
			start: 0,
			current: 0,
		})
		assert.equal(result.future.start, 100)
		assert.ok(Math.abs(result.future.current + 100) < 0.001)
		assert.equal(result.released.timeline, 0)
		assert.ok(Math.abs(result.released.start - 100) < 0.001)
		assert.equal(result.released.paused, 250)
		assert.ok(result.running.timeline > 0)
		assert.ok(Math.abs(result.running.frame - result.running.timeline) < 0.001)
		assert.ok(
			Math.abs(result.running.current - (result.running.timeline - 100)) <
				0.001,
		)
		assert.ok(result.running.now >= result.running.timeline)
		assert.equal(result.running.paused, 250)
	} finally {
		await browser.close()
	}
})
