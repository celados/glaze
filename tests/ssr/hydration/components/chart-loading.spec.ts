import { expect, test } from '../diagnostics'
import { claimed, hydrated, serverSection, watchWarnings } from '../hydration'

test('Chart loading placeholders: server-render area, bar and line skeletons and hydrate cleanly', async ({
	page,
	request,
}) => {
	const warnings = watchWarnings(page)
	const html = await serverSection(request, 'chart-loading')
	expect.soft(html).toContain('Loading area')
	expect.soft(html).toContain('Loading line')
	await hydrated(page)
	expect(await claimed(page, 'chart-loading')).toMatchObject({
		connected: true,
	})
	await page.getByRole('button', { name: 'Switch loading sweep' }).click()
	await expect(
		page.getByTestId('chart-loadings').locator('.ts-chart-host'),
	).toHaveCount(3)
	expect(warnings).toEqual([])
})
