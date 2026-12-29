import { expect, test } from '../diagnostics'
import { claimed, hydrated, serverSection, watchWarnings } from '../hydration'

test('CandlestickChart, ScatterChart, LiveLineChart and SparklineChart hydrate without warnings', async ({
	page,
	request,
}) => {
	const warnings = watchWarnings(page)
	const html = await serverSection(request, 'cartesian-charts')
	expect.soft(html).toContain('Revenue sparkline')
	await hydrated(page)
	expect(await claimed(page, 'cartesian-charts')).toMatchObject({
		connected: true,
	})
	await page.getByRole('button', { name: 'Switch cartesian look' }).click()
	await expect(
		page.getByTestId('cartesian-charts').locator('> div'),
	).toHaveCount(4)
	expect(warnings).toEqual([])
})
