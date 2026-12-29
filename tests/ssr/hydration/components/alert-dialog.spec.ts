import { expect, test } from '../diagnostics'
import { claimed, hydrated, serverSection, watchWarnings } from '../hydration'

// The UI SDK AlertDialog (docs/ui-sdk-migration/components/alert-dialog.md):
// closed, the server renders only the trigger; the client claims it and opens
// a named, described alertdialog with focus on Cancel.
test('AlertDialog hydrates closed and opens', async ({ page, request }) => {
	const warnings = watchWarnings(page)
	const section = await serverSection(request, 'alert-dialog')
	expect(section).toMatch(
		/data-slot="alert-dialog-trigger"[^>]*>Delete fixture/,
	)
	expect(section).not.toContain('Delete the fixture?')

	await hydrated(page)
	const nodes = await claimed(page, 'alert-dialog')
	expect(nodes.count).toBeGreaterThanOrEqual(1)
	expect(nodes.connected).toBe(true)
	const trigger = page.getByRole('button', { name: 'Delete fixture' })
	await trigger.click()
	const dialog = page.getByRole('alertdialog', { name: 'Delete the fixture?' })
	await expect(dialog).toBeVisible()
	await expect(dialog).toHaveAccessibleDescription('It cannot be undone.')
	await expect(dialog.getByRole('button', { name: 'Cancel' })).toBeFocused()
	await page.keyboard.press('Escape')
	await expect(dialog).toBeHidden()
	await expect(trigger).toBeFocused()
	expect(warnings).toEqual([])
})
