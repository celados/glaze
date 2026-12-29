import type { Page } from '@playwright/test'

import { expect, test } from '@playwright/test'

import { openStory, storyUrl } from './story'

async function openProbe(page: Page, kind = 'hooks') {
	await openStory(page, 'probes--chart-regressions', {}, { kind })
}

test('brush selection survives a y-only update', async ({ page }) => {
	await openProbe(page)
	await page.getByRole('button', { name: 'Probe brush' }).click()
	await expect(page.locator('[data-readout="chart-probe"]')).toHaveText(
		'[300,700]',
	)
})

test('only the current draw completes a snap', async ({ page }) => {
	await openProbe(page)
	await page.getByRole('button', { name: 'Probe snap' }).click()
	await expect(page.locator('[data-readout="chart-probe"]')).toHaveText(
		JSON.stringify({
			replaced: 0,
			step: 'glide',
			pendingAfterDispose: 0,
		}),
	)
})

test('initially paused live line keeps the latest sample without a roll', async ({
	page,
}) => {
	await openProbe(page)
	await page.getByRole('button', { name: 'Probe paused frame' }).click()
	await expect(page.locator('[data-readout="chart-probe"]')).toHaveText(
		JSON.stringify({
			latest: 7,
			rolling: false,
		}),
	)
})

for (const kind of ['pie', 'markers', 'heatmap'] as const) {
	test(`${kind} lifecycle`, async ({ page }) => {
		await openProbe(page, kind)
		if (kind === 'heatmap') {
			await expect(page.getByText('Overlay boundary')).toBeVisible()
			return
		}
		await expect(page.locator('svg.ts-chart').first()).toBeVisible()
		await page.getByRole('button', { name: 'Enable' }).click()
		if (kind === 'pie') {
			await expect(page.locator('svg.ts-chart').first()).toHaveAttribute(
				'viewBox',
				'0 0 560 560',
			)
		} else {
			const marker = page.locator('.gc-evt-act-0-0-0').first()
			await expect(marker).toBeVisible()
			await marker.dispatchEvent('click')
			await expect(page.getByText('Marker clicked')).toBeVisible()
		}
	})
}

test('live line overlay tracks focus through JSX', async ({ page }) => {
	await page.goto(storyUrl('charts-live-line-chart--overlay'))
	await expect(page.getByText(/^Trend ·/)).toBeVisible()
	const surface = page
		.locator('.ts-chart-host')
		.filter({ has: page.getByRole('img', { name: 'Live line chart' }) })
		.locator('.ts-chart-surface')
	await surface.hover({ position: { x: 180, y: 100 } })
	await expect(
		page.getByText('Scrubbed', { exact: true }).first(),
	).toBeVisible()
	await page.mouse.move(0, 0)
	await expect(page.getByText(/^Trend ·/)).toBeVisible()
})

test('live samples keep the existing pointer listeners', async ({ page }) => {
	await page.addInitScript(() => {
		const add = EventTarget.prototype.addEventListener
		EventTarget.prototype.addEventListener = function (
			type: string,
			listener: EventListenerOrEventListenerObject | null,
			options?: boolean | AddEventListenerOptions,
		) {
			if (
				type === 'pointermove' &&
				this instanceof HTMLDivElement &&
				this.querySelector(':scope > .ts-chart-host') !== null
			) {
				const installs = Number(document.documentElement.dataset.probe ?? 0)
				document.documentElement.dataset.probe = String(installs + 1)
			}
			add.call(this, type, listener, options)
		}
	})
	await page.goto(storyUrl('charts-live-line-chart--overlay'))
	await expect(page.getByText(/^Trend ·/)).toBeVisible()
	const root = page.locator('html')
	await expect(root).toHaveAttribute('data-probe', /^[1-9]/)
	const installs = await root.getAttribute('data-probe')
	const push = page.getByRole('button', { name: 'Push sample' })
	await push.click()
	await push.click()
	expect(await root.getAttribute('data-probe')).toBe(installs)
})

test('an initially paused chart ends its y-label animation loop', async ({
	page,
}) => {
	await openProbe(page, 'paused')
	await expect(page.locator('svg.ts-chart')).toHaveCount(2)
	// The static first frame still labels its y axis, picked on the data's own domain (not the 0..100 seed).
	// Samples [3, 7] draw on 2..8: the labels step 2, not the 0..100 seed's 25 (which labels nothing here).
	await expect(
		page.locator('[aria-hidden="true"] > .ts-chart-host svg.ts-chart text'),
	).toHaveText(['2.00', '4.00', '6.00', '8.00'])
	await expect
		.poll(() =>
			page.evaluate(async () => {
				const request = window.requestAnimationFrame
				let scheduled = 0
				window.requestAnimationFrame = (callback) => {
					scheduled += 1
					return request(callback)
				}
				try {
					for (let frame = 0; frame < 8; frame += 1) {
						await new Promise(request)
					}
					return scheduled
				} finally {
					window.requestAnimationFrame = request
				}
			}),
		)
		.toBe(0)
})

// The host remounts its layers on every size change. A sector layer remounted after the entrance must draw at rest:
// a replayed sweep starts from zero-width seeds (only their separator strokes show) and waits for a frame, so with
// frames held (a capture, a throttled tab) the chart stays blank.
test('a sunburst resized after its entrance draws its sectors at rest', async ({
	page,
}) => {
	await page.setViewportSize({ width: 900, height: 800 })
	await page.goto(storyUrl('charts-sunburst-chart--default'))
	const sectors = page.locator('g.bk-sb-mark path')
	await expect(sectors.first()).toBeVisible()
	// The entrance has settled once the sectors run no grow animation.
	await expect
		.poll(
			() =>
				sectors
					.first()
					.evaluate((path) => getComputedStyle(path).animationName),
			{ timeout: 10_000 },
		)
		.toBe('none')
	await sectors.first().evaluate((first) => {
		;(window as unknown as { before: Element }).before = first
		window.requestAnimationFrame = () => 0
	})
	await page.setViewportSize({ width: 360, height: 800 })
	await expect
		.poll(() =>
			sectors
				.first()
				.evaluate(
					(path) => path !== (window as unknown as { before: Element }).before,
				),
		)
		.toBe(true)
	const narrowest = await sectors.evaluateAll((paths) =>
		Math.min(
			...paths.map((path) => {
				const box = (path as SVGGraphicsElement).getBBox()
				return Math.min(box.width, box.height)
			}),
		),
	)
	expect(narrowest).toBeGreaterThan(2)
})
