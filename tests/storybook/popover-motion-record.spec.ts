import { expect, test } from '@playwright/test'
import { writeFileSync } from 'node:fs'

import { readFrames, startFrames, stopFrames } from './popup-frames'
import { storyUrl } from './story'

// Records the Popover's enter and exit frame by frame for the pilot's motion
// comparison (docs/ui-sdk-migration/components/popover.md; the recorded frames are
// popover-frames.json). It selects UI SDK's content only: the old tween's run
// on origin/main used this file as of 38cca629, which also matched the Ark
// panel. Run against a Storybook with
//   POPOVER_FRAMES_OUT=<file.json> GLAZE_REMOTE=true GLAZE_STORYBOOK_URL=<url>
// Skipped without POPOVER_FRAMES_OUT; the always-on motion assertions are in
// popover.spec.ts.

const out = process.env.POPOVER_FRAMES_OUT
const content = '[data-slot="popover-content"]'

type Run = {
	story: string
	rate: number
	reduced: boolean
}

const runs: Run[] = [
	{ story: 'fluid-popover--default', rate: 1, reduced: false },
	{ story: 'fluid-popover--top', rate: 1, reduced: false },
	{ story: 'fluid-popover--default', rate: 0.2, reduced: false },
	{ story: 'fluid-popover--default', rate: 1, reduced: true },
]

test.skip(!out, 'set POPOVER_FRAMES_OUT to record')

test('record popover enter and exit frames', async ({ page }) => {
	test.setTimeout(240_000)
	const results: Record<string, unknown>[] = []
	for (const run of runs)
		for (const repeat of [1, 2]) {
			await page.emulateMedia({
				reducedMotion: run.reduced ? 'reduce' : 'no-preference',
			})
			await page.goto(storyUrl(run.story))
			await expect(page.locator('[data-ready]')).toHaveCount(1)
			// Variant: an enter transition-delay (POPOVER_FRAMES_ENTER_DELAY=-28ms)
			// to measure whether CSS alone can close the enter's start lag.
			if (process.env.POPOVER_FRAMES_ENTER_DELAY)
				await page.addStyleTag({
					content: `[data-slot="popover-content"]:not([data-ending-style]) { transition-delay: ${process.env.POPOVER_FRAMES_ENTER_DELAY} }`,
				})
			const trigger = page.locator('[data-key="trigger"]')
			// First use pays module and style costs: one full cycle first.
			await trigger.click()
			await page.waitForTimeout(500)
			await page.keyboard.press('Escape')
			await page.waitForTimeout(500)
			const cdp = await page.context().newCDPSession(page)
			await cdp.send('Animation.enable')
			await cdp.send('Animation.setPlaybackRate', { playbackRate: run.rate })
			const span = Math.round(450 / run.rate)
			await startFrames(page, content)
			await trigger.click()
			await page.waitForTimeout(span)
			const timing = await page.evaluate((selector) => {
				const el = document.querySelector(selector)!
				return el.getAnimations({ subtree: false }).map((a) => ({
					name: (a as CSSTransition).transitionProperty ?? a.constructor.name,
					...(a.effect as KeyframeEffect).getTiming(),
				}))
			}, content)
			const enter = await readFrames(page)
			await page.keyboard.press('Escape')
			await page.waitForTimeout(span)
			const all = await stopFrames(page)
			await cdp.send('Animation.setPlaybackRate', { playbackRate: 1 })
			await cdp.detach()
			results.push({
				...run,
				repeat,
				enterTiming: timing,
				enterFrameCount: enter.frames.length,
				events: all.events,
				frames: all.frames,
			})
		}
	writeFileSync(out!, JSON.stringify(results))
})
