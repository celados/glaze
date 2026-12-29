import { expect, test } from '@playwright/test'

import { collectErrors, openStory, storyUrl } from './story'

test.describe('SparklineChart', () => {
	test('pointer hover, keyboard scrubbing, and Escape update overlay readout', async ({
		page,
	}) => {
		const errors = collectErrors(page)
		await page.goto(storyUrl('charts-sparkline-chart--overlay'))
		const svg = page.locator(
			'svg[role="img"][aria-label="Revenue with overlay"]',
		)
		await expect(svg).toBeVisible()
		await expect(page.getByText('Day 24')).toBeVisible()

		const box = await svg.boundingBox()
		expect(box).not.toBeNull()
		await page.mouse.move(box!.x + box!.width * 0.1, box!.y + box!.height * 0.5)
		await expect(page.getByText(/^Day [1-4]$/)).toBeVisible()

		await page.mouse.move(box!.x + box!.width + 40, box!.y + box!.height + 40)
		await expect(page.getByText('Day 24')).toBeVisible()

		await svg.focus()
		await page.keyboard.press('ArrowRight')
		await expect(page.getByText('Day 2')).toBeVisible()
		await page.keyboard.press('End')
		await expect(page.getByText('Day 24')).toBeVisible()
		await page.keyboard.press('Home')
		await expect(page.getByText('Day 1')).toBeVisible()
		await page.keyboard.press('Escape')
		await expect(page.getByText('Day 24')).toBeVisible()
		expect(errors).toEqual([])
	})

	test('controlled hoverIndex synchronizes all sparklines in a group', async ({
		page,
	}) => {
		const errors = collectErrors(page)
		await page.goto(storyUrl('charts-sparkline-chart--synced-group'))
		const svgs = page.locator('svg[role="img"]')
		await expect(svgs).toHaveCount(3)

		const firstBox = await svgs.nth(0).boundingBox()
		expect(firstBox).not.toBeNull()
		const initialText = await page.locator('#storybook-root').innerText()
		await page.mouse.move(
			firstBox!.x + firstBox!.width * 0.1,
			firstBox!.y + firstBox!.height * 0.5,
		)
		await expect
			.poll(async () => page.locator('#storybook-root').innerText())
			.not.toBe(initialText)
		expect(errors).toEqual([])
	})

	test('MetricCard pattern updates headline value and period label on hover', async ({
		page,
	}) => {
		const errors = collectErrors(page)
		await openStory(page, 'patterns-blocks-metric-card--default')
		const svg = page.locator('svg[role="img"][aria-label="Revenue"]')
		await expect(svg).toBeVisible()
		await expect(page.getByText('Day 24').first()).toBeVisible()

		const box = await svg.boundingBox()
		expect(box).not.toBeNull()
		await page.mouse.move(box!.x + box!.width * 0.1, box!.y + box!.height * 0.5)
		await expect(page.getByText(/^Day [1-5]$/).first()).toBeVisible()
		expect(errors).toEqual([])
	})

	test('toggling dot, mutating a Solid store in place, retuning springConfig, and string-returning overlay', async ({
		page,
	}) => {
		const errors = collectErrors(page)
		await page.goto(storyUrl('charts-sparkline-chart--controlled-state'))
		const controlledSvg = page.locator(
			'svg[role="img"][aria-label="Controlled store sparkline"]',
		)
		await expect(controlledSvg).toBeVisible()
		const dot = controlledSvg.locator('circle')
		await expect(dot).toHaveCount(0)

		// (5a) Toggling dot false -> true while hoverIndex=1 is fixed must sync cy to 4 (not 0).
		await page.getByRole('button', { name: 'Show dot' }).click()
		await expect(dot).toHaveCount(1)
		await expect
			.poll(async () => Number(await dot.getAttribute('cy')))
			.toBeCloseTo(4, 1)

		// (6a) In-place Solid store mutation updates the active dot's cy from 4 -> 36.
		await page.getByRole('button', { name: 'Flip middle point' }).click()
		await expect
			.poll(async () => Number(await dot.getAttribute('cy')), { timeout: 2000 })
			.toBeCloseTo(36, 1)

		// (5c) Retuning springConfig on an unchanged hover target rebuilds the spring cleanly
		// and moves smoothly to Point C (x = 196, cy = 20) when hoverIndex changes.
		await page.getByRole('button', { name: 'Snappy spring' }).click()
		await page.getByRole('button', { name: 'Move to Point C' }).click()
		await expect
			.poll(async () => Number(await dot.getAttribute('cy')), { timeout: 2000 })
			.toBeCloseTo(20, 1)

		// (6b) Plain string-returning overlay updates reactively on hover and resets on leave.
		const stringSvg = page.locator(
			'svg[role="img"][aria-label="String overlay sparkline"]',
		)
		await expect(page.getByText('idle')).toBeVisible()
		const box = await stringSvg.boundingBox()
		expect(box).not.toBeNull()
		await page.mouse.move(box!.x + box!.width * 0.1, box!.y + box!.height * 0.5)
		await expect(page.getByText(/^Day [1-4]$/)).toBeVisible()
		await page.mouse.move(box!.x + box!.width + 40, box!.y + box!.height + 40)
		await expect(page.getByText('idle')).toBeVisible()
		expect(errors).toEqual([])
	})
})
