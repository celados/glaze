import { expect, test } from '../diagnostics'
import { claimed, hydrated, serverSection, watchWarnings } from '../hydration'

test('StatusGlyph: server-renders circle and warning triangle; conditional status hydrates and swaps shape', async ({
	page,
	request,
}) => {
	const warnings = watchWarnings(page)
	const html = await serverSection(request, 'status-glyph')
	expect.soft(html).toContain('<circle')
	expect.soft(html).toContain('<path')
	await hydrated(page)
	expect(await claimed(page, 'status-glyph')).toMatchObject({ connected: true })
	const glyph = page.getByTestId('status-glyph-conditional')
	await expect(glyph.locator('circle')).toHaveCount(1)
	await page.getByRole('button', { name: 'Switch glyph status' }).click()
	await expect(glyph.locator('circle')).toHaveCount(0)
	expect(warnings).toEqual([])
})
