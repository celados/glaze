import { expect, test } from '../diagnostics'
import {
	claimed,
	held,
	hydrated,
	sampleThroughHydration,
	serverSection,
	watchWarnings,
} from '../hydration'

// Progress on UI SDK (docs/ui-sdk-migration/components/progress.md): the server
// renders the progressbar with its name and value, the visible value, the
// fill's value (`--progress-value`) and the ring's arc; before hydration the
// fill and the arc already sit at the value, and at hydration neither moves
// (no spring from empty). The client claims the server nodes.
test('Progress: the server renders the value and the fill in place; hydration claims it without moving; then a value springs', async ({
	page,
	request,
}) => {
	const warnings = watchWarnings(page)
	const html = await serverSection(request, 'progress')
	expect
		.soft(html)
		.toMatch(
			/data-slot="progress" role="progressbar"[^>]*aria-valuenow="40"[^>]*aria-valuetext="40%"/,
		)
	expect
		.soft(html)
		.toMatch(/role="progressbar"[^>]*style="--progress-value:40%"/)
	// The server's root is named by its label (UI SDK 0.1.0-beta.7,
	// docs/ui-sdk-migration/upstream/progress-server-label.issue.md).
	expect
		.soft(html)
		.toMatch(/role="progressbar"[^>]*aria-labelledby="([^"]+)"[\s\S]*id="\1"/)
	expect.soft(html).toContain('Server upload')
	expect.soft(html).toMatch(/data-slot="progress-value"[^>]*>40%</)
	// Indeterminate: no value, every part marked.
	expect
		.soft(html)
		.toMatch(/role="progressbar"(?:(?!aria-valuenow)[^>])*data-indeterminate/)
	// The ring: an svg with the arc on UI SDK's indicator.
	expect.soft(html).toMatch(/<circle[^>]*data-slot="progress-indicator"/)
	expect.soft(html).toMatch(/pathLength="100"/)

	// Before hydration the fill is 40% in and the arc leaves 60 hundredths.
	await held(page)
	const shares = () =>
		page.evaluate(() => {
			const fill = document.querySelector(
				'[data-testid] div[data-slot="progress-indicator"]',
			)!
			const f = fill.getBoundingClientRect()
			const t = fill.parentElement!.getBoundingClientRect()
			const arc = document.querySelector(
				'[data-testid] circle[data-slot="progress-indicator"]',
			)!
			return {
				fill: Math.round(((f.right - t.left) / t.width) * 100),
				arc: parseFloat(
					getComputedStyle(arc).strokeDashoffset.replace('calc(', ''),
				),
			}
		})
	expect(await shares()).toEqual({ fill: 40, arc: 60 })

	// Through hydration, every frame: the fill and the arc stay at the value.
	const sampler = await sampleThroughHydration(page, () => {
		const fill = document.querySelector('div[data-slot="progress-indicator"]')
		const arc = document.querySelector('circle[data-slot="progress-indicator"]')
		if (!fill || !arc) return null
		const f = fill.getBoundingClientRect()
		const t = fill.parentElement!.getBoundingClientRect()
		if (t.width === 0) return null
		return {
			fill: Math.round(((f.right - t.left) / t.width) * 100),
			arc: parseFloat(
				getComputedStyle(arc).strokeDashoffset.replace('calc(', ''),
			),
		}
	})
	await hydrated(page)
	const samples = await sampler.samples()
	expect(samples.some((sample) => sample.hydrated)).toBe(true)
	for (const sample of samples)
		expect(sample.value).toEqual({ fill: 40, arc: 60 })

	const nodes = await claimed(page, 'progress')
	expect(nodes.count).toBeGreaterThanOrEqual(10)
	expect(nodes.connected).toBe(true)
	// Named by its label once hydrated.
	await expect(
		page.getByRole('progressbar', { name: 'Server upload' }),
	).toHaveAttribute('aria-valuenow', '40')
	await expect(
		page.getByRole('progressbar', { name: 'Server preparing' }),
	).not.toHaveAttribute('aria-valuenow')
	// Hydration announces nothing (R22): the status nodes are empty.
	const status = page.locator('[data-slot="progress-status"]')
	await expect(status).toHaveText(['', '', ''])

	// After hydration a value change springs, the fill and the arc (the
	// reviewer's probe, PR #363): transitions start on both and the fill passes
	// through the values between 40 and 80.
	await page.evaluate(() => {
		const w = window as unknown as {
			__started: string[]
			__fills: number[]
			__sampling: boolean
		}
		w.__started = []
		w.__fills = []
		w.__sampling = true
		document.addEventListener(
			'transitionstart',
			(event) => {
				const target = event.target as Element
				if (target.matches('[data-slot="progress-indicator"]'))
					w.__started.push(`${target.localName} ${event.propertyName}`)
			},
			true,
		)
		const tick = () => {
			if (!w.__sampling) return
			const fill = document.querySelector(
				'div[data-slot="progress-indicator"]',
			)!
			const f = fill.getBoundingClientRect()
			const t = fill.parentElement!.getBoundingClientRect()
			w.__fills.push(Math.round(((f.right - t.left) / t.width) * 100))
			requestAnimationFrame(tick)
		}
		requestAnimationFrame(tick)
	})
	await page.getByRole('button', { name: 'Set 80' }).click()
	await expect(
		page.getByRole('progressbar', { name: 'Server upload' }),
	).toHaveAttribute('aria-valuenow', '80')
	await expect.poll(() => shares()).toEqual({ fill: 80, arc: 20 })
	const probe = await page.evaluate(() => {
		const w = window as unknown as {
			__started: string[]
			__fills: number[]
			__sampling: boolean
		}
		w.__sampling = false
		return { started: w.__started, fills: w.__fills }
	})
	expect([...new Set(probe.started)].sort()).toEqual([
		'circle stroke-dashoffset',
		'div transform',
	])
	expect(
		probe.fills.filter((fill) => fill > 40 && fill < 80).length,
	).toBeGreaterThan(2)
	await expect(status.first()).toHaveText('80%')
	expect(warnings).toEqual([])
})
