import { expect, test } from '../diagnostics'
import { claimed, hydrated, serverSection, watchWarnings } from '../hydration'

test('Waterfall: server-renders expanded spans, marks and columns; conditional size and selection hydrate', async ({
	page,
	request,
}) => {
	const warnings = watchWarnings(page)
	const html = await serverSection(request, 'waterfall')
	expect.soft(html).toContain('GET /api')
	expect.soft(html).toContain('db.query')
	expect.soft(html).toContain('TTFB')
	await hydrated(page)
	expect(await claimed(page, 'waterfall')).toMatchObject({ connected: true })
	const waterfall = page.getByTestId('waterfall-conditional')
	const beforeClass = await waterfall.getAttribute('class')
	await page.getByRole('button', { name: 'Compact waterfall' }).click()
	await expect.poll(() => waterfall.getAttribute('class')).not.toBe(beforeClass)
	const renderRow = waterfall.locator('[data-slot="waterfall-row"]', {
		hasText: 'render',
	})
	await renderRow.click()
	await expect(renderRow).toHaveAttribute('aria-selected', 'true')
	expect(warnings).toEqual([])
})
