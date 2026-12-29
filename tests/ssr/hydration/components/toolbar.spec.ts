import { expect, test } from '../diagnostics'
import { claimed, hydrated, serverSection, watchWarnings } from '../hydration'

// Toolbar (UI SDK): the server renders the toolbar, its buttons and its
// separator; hydrated, the arrows move between the buttons.
test('Toolbar: the server renders the toolbar and its items; hydrated, arrows move', async ({
	page,
	request,
}) => {
	const warnings = watchWarnings(page)
	const html = await serverSection(request, 'toolbar')
	expect
		.soft(html)
		.toMatch(
			/role="toolbar"[^>]*aria-label="Server tools"|aria-label="Server tools"[^>]*role="toolbar"/,
		)
	expect.soft(html).toContain('Server cut')
	expect.soft(html).toMatch(/role="separator"/)
	await hydrated(page)
	expect(await claimed(page, 'toolbar')).toMatchObject({ connected: true })
	await page.getByRole('button', { name: 'Server cut' }).focus()
	await page.keyboard.press('ArrowRight')
	await expect(page.getByRole('button', { name: 'Server copy' })).toBeFocused()
	await page.keyboard.press('ArrowRight')
	await expect(page.getByRole('button', { name: 'Server paste' })).toBeFocused()
	await expect(
		page.getByRole('button', { name: 'Server paste' }),
	).toHaveAttribute('aria-disabled', 'true')
	expect(warnings).toEqual([])
})
