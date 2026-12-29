import { expect, test } from '../diagnostics'
import { claimed, hydrated, serverSection, watchWarnings } from '../hydration'

test('HeatmapChart, SankeyChart, SunburstChart and ChoroplethChart hydrate without warnings', async ({
	page,
	request,
}) => {
	const warnings = watchWarnings(page)
	const html = await serverSection(request, 'hierarchy-charts')
	expect.soft(html.length).toBeGreaterThan(0)
	await hydrated(page)
	expect(await claimed(page, 'hierarchy-charts')).toMatchObject({
		connected: true,
	})
	await page.getByRole('button', { name: 'Switch hierarchy look' }).click()
	await expect(
		page.getByTestId('hierarchy-charts').locator('> div'),
	).toHaveCount(4)
	expect(warnings).toEqual([])
})
