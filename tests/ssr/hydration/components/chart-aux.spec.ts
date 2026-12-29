import { expect, test } from '../diagnostics'
import { claimed, hydrated, serverSection, watchWarnings } from '../hydration'

test('ChartBrushLayout, ChartLegend and ProfitLossLine: server-render and hydrate with conditional options', async ({
	page,
	request,
}) => {
	const warnings = watchWarnings(page)
	const html = await serverSection(request, 'chart-aux')
	expect.soft(html).toContain('bk-brush')
	expect.soft(html).toContain('Breakdown')
	expect.soft(html).toContain('Revenue')
	await hydrated(page)
	expect(await claimed(page, 'chart-aux')).toMatchObject({ connected: true })
	await page.getByRole('button', { name: 'Toggle aux charts' }).click()
	await expect(
		page.getByTestId('chart-aux').locator('.bk-legend-item-hovered'),
	).toHaveCount(1)
	expect(warnings).toEqual([])
})
