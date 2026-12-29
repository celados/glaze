import { expect, test } from '@playwright/test'

import { collectErrors, storyUrl } from './story'

test('chart guides keep their geometry while the line chart is hovered', async ({
	page,
}) => {
	const errors = collectErrors(page)
	await page.goto(storyUrl('charts-chartguides--line'))
	const chart = page.getByRole('img', { name: 'Release progress' })
	const guides = chart.locator('.gc-guide')
	await expect(guides).toHaveCount(4)
	await expect(chart.getByText('Release')).toBeVisible()
	const boxes = await guides.evaluateAll((nodes) =>
		nodes.map((node) => node.getBoundingClientRect().toJSON()),
	)
	const box = await chart.boundingBox()
	if (!box) throw new Error('Chart has no plot')
	await expect(async () => {
		const x = box.x + box.width * 0.47
		const y = box.y + box.height * 0.5
		await page.mouse.move(x - 1, y)
		await page.mouse.move(x, y)
		await expect(
			page.locator('.ts-chart-tooltip').getByText('39', { exact: true }),
		).toBeVisible({ timeout: 400 })
	}).toPass()
	expect(
		await guides.evaluateAll((nodes) =>
			nodes.map((node) => node.getBoundingClientRect().toJSON()),
		),
	).toEqual(boxes)
	expect(errors).toEqual([])
})

test('tooltip rows keep their elements as the pointer moves to another point', async ({
	page,
}) => {
	await page.goto(storyUrl('charts-chartguides--line'))
	const chart = page.getByRole('img', { name: 'Release progress' })
	const box = await chart.boundingBox()
	if (!box) throw new Error('Chart has no plot')
	const tooltip = page.locator('.ts-chart-tooltip')
	const y = box.y + box.height * 0.5
	const value = tooltip.getByText('39', { exact: true })
	await expect(async () => {
		await page.mouse.move(box.x + box.width * 0.46, y)
		await page.mouse.move(box.x + box.width * 0.47, y)
		await expect(value).toBeVisible({ timeout: 400 })
	}).toPass()
	const element = await value.elementHandle()
	if (!element) throw new Error('Tooltip has no value')
	await page.mouse.move(box.x + box.width * 0.8, y, { steps: 4 })
	await expect(value).toHaveCount(0)
	expect(
		await element.evaluate((node) => [node.isConnected, node.textContent]),
	).toEqual([true, expect.stringMatching(/^(?!39$)\d+$/)])
})

for (const [name, label, expected] of [
	['area', 'Release progress area', 4],
	['composed', 'Composed release progress', 4],
	['bar', 'Daily progress', 3],
] as const) {
	test(`${name} chart draws supported guides`, async ({ page }) => {
		const errors = collectErrors(page)
		await page.goto(storyUrl(`charts-chartguides--${name}`))
		const chart = page.getByRole('img', { name: label })
		await expect(chart.locator('.gc-guide')).toHaveCount(expected)
		await expect(chart.getByText('Release')).toBeVisible()
		expect(errors).toEqual([])
	})
}

test('composed guides show the source range when a bar is the primary point', async ({
	page,
}) => {
	await page.goto(storyUrl('charts-chartguides--composed-interactive'))
	const chart = page.getByRole('img', { name: 'Composed release progress' })
	const box = await chart.boundingBox()
	if (!box) throw new Error('Chart has no plot')
	const tooltip = page.locator('.ts-chart-tooltip')
	await expect(async () => {
		await page.mouse.move(box.x + box.width * 0.58, box.y + box.height * 0.5)
		await expect(tooltip.getByText('Forecast range')).toBeVisible({
			timeout: 400,
		})
		await expect(tooltip.getByText('168', { exact: true })).toBeVisible()
	}).toPass()
})

for (const [story, expectedDots] of [
	['band-interaction', 3],
	['band-standalone', 2],
] as const) {
	test(`${story} follows keyboard focus with a range and boundary dots`, async ({
		page,
	}) => {
		await page.goto(storyUrl(`charts-chartguides--${story}`))
		await page.locator('.ts-chart-host svg.ts-chart').focus()
		await page.keyboard.press('ArrowRight')
		const tooltip = page.locator('.ts-chart-tooltip')
		await expect(tooltip.getByText('Forecast range')).toBeVisible()
		await expect(tooltip.getByText('24 – 45', { exact: true })).toBeVisible()
		await expect(page.locator('.gc-hov-dot circle:visible')).toHaveCount(
			expectedDots,
		)
	})
}
