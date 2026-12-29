import { expect, test } from '../diagnostics'
import { claimed, hydrated, serverSection, watchWarnings } from '../hydration'

// The UI SDK Menu (docs/ui-sdk-migration/components/menu.md): closed, the
// server renders the trigger; the client claims it and opens the menu from
// the keyboard with the first row highlighted.
test('Menu hydrates closed and opens', async ({ page, request }) => {
	const warnings = watchWarnings(page)
	const section = await serverSection(request, 'menu')
	expect(section).toMatch(/data-slot="menu-trigger"[^>]*>Menu fixture/)
	expect(section).toMatch(/aria-haspopup="menu"/)
	expect(section).not.toContain('Rename fixture')

	await hydrated(page)
	const nodes = await claimed(page, 'menu')
	expect(nodes.count).toBeGreaterThanOrEqual(1)
	expect(nodes.connected).toBe(true)
	const trigger = page.getByRole('button', { name: 'Menu fixture' })
	await trigger.focus()
	await page.keyboard.press('Enter')
	await expect(page.getByRole('menu')).toBeVisible()
	await expect(
		page.getByRole('menuitem', { name: 'Rename fixture' }),
	).toBeFocused()
	await page.keyboard.press('Escape')
	await expect(page.getByRole('menu')).toBeHidden()
	await expect(trigger).toBeFocused()

	// A trigger in function-form `render` is claimed too, and opens its menu
	//.
	const rendered = page.getByRole('button', { name: 'Rendered trigger' })
	await rendered.click()
	await expect(
		page.getByRole('menuitem', { name: 'Copy fixture' }),
	).toBeVisible()
	await page.keyboard.press('Escape')
	expect(warnings).toEqual([])
})
