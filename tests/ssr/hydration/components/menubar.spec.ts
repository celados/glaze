import { expect, test } from '../diagnostics'
import { claimed, hydrated, serverSection, watchWarnings } from '../hydration'

// The UI SDK Menubar (docs/ui-sdk-migration/components/menubar.md): the server
// renders the named bar and its closed triggers; the client claims them, keeps
// one tab stop and moves between menus with the arrow keys.
test('Menubar hydrates closed, then moves between menus', async ({
	page,
	request,
}) => {
	const warnings = watchWarnings(page)
	const section = await serverSection(request, 'menubar')
	expect(section).toMatch(/data-slot="menubar"[^>]*role="menubar"/)
	expect(section).toMatch(/aria-label="Menubar fixture"/)
	expect(section).toMatch(/data-slot="menu-trigger"[^>]*>File fixture/)
	expect(section).not.toContain('New fixture')

	await hydrated(page)
	const nodes = await claimed(page, 'menubar')
	expect(nodes.count).toBeGreaterThanOrEqual(3)
	expect(nodes.connected).toBe(true)
	const file = page.getByRole('menuitem', { name: 'File fixture' })
	const edit = page.getByRole('menuitem', { name: 'Edit fixture' })
	await file.focus()
	await page.keyboard.press('ArrowRight')
	await expect(edit).toBeFocused()
	await page.keyboard.press('Enter')
	await expect(
		page.getByRole('menuitem', { name: 'Undo fixture' }),
	).toBeFocused()
	await page.keyboard.press('ArrowLeft')
	await expect(
		page.getByRole('menuitem', { name: 'New fixture' }),
	).toBeFocused()
	await page.keyboard.press('Escape')
	await expect(file).toBeFocused()
	expect(warnings).toEqual([])
})
