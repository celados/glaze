import { expect, test } from '@playwright/test'

import { collectErrors, storyUrl } from './story'

test('StatFlow updates the accessible value and animates its digits', async ({
	page,
}) => {
	const errors = collectErrors(page)
	await page.goto(storyUrl('charts-statandprofit--stat'))
	await expect(page.getByRole('img', { name: '1,250' })).toBeVisible()
	await page.getByRole('button', { name: 'Update data' }).click()
	const number = page.getByRole('img', { name: '19,847' })
	await expect(number).toBeVisible()
	await expect
		.poll(() =>
			number.evaluate(
				(element) =>
					element.shadowRoot
						?.querySelector('.number')
						?.getAnimations({ subtree: true }).length ?? 0,
			),
		)
		.toBeGreaterThan(0)
	expect(errors).toEqual([])
})

test('ProfitLossLine renders both signs and responds to pointer hover', async ({
	page,
}) => {
	const errors = collectErrors(page)
	await page.goto(storyUrl('charts-statandprofit--profit'))
	const chart = page.getByRole('img', { name: 'Profit and loss by day' })
	await expect(chart.locator('linearGradient stop')).toHaveCount(4)
	const box = await chart.boundingBox()
	if (!box) throw new Error('Chart has no plot')
	await expect(async () => {
		await page.mouse.move(box.x + box.width * 0.5, box.y + box.height * 0.5)
		await expect(page.locator('.ts-chart-tooltip')).toBeVisible({
			timeout: 400,
		})
	}).toPass()
	await expect(chart.locator('linearGradient stop').first()).toHaveCSS(
		'stop-opacity',
		'0.25',
	)
	await expect(chart.locator('linearGradient stop').last()).toHaveCSS(
		'stop-opacity',
		'1',
	)
	expect(errors).toEqual([])
})

for (const [story, selector] of [
	['series-point-marker', 'svg circle[r="6"]'],
	['tooltip-panel', 'text=Requests'],
	['bar-skeleton', 'svg > g rect'],
] as const) {
	test(`${story} shows its standalone demo`, async ({ page }) => {
		const errors = collectErrors(page)
		await page.goto(storyUrl(`charts-chart-parts--${story}`))
		await expect(page.locator(selector).first()).toBeVisible()
		expect(errors).toEqual([])
	})
}
