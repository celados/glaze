import { expect, test } from '../diagnostics'
import { claimed, hydrated, serverSection, watchWarnings } from '../hydration'

// The UI SDK Dialog (docs/ui-sdk-migration/components/dialog.md): closed, the
// server renders only the trigger; the client claims it and the dialog opens.
test('Dialog hydrates closed', async ({ page, request }) => {
	const warnings = watchWarnings(page)
	const section = await serverSection(request, 'dialog')
	expect(section).toMatch(/data-slot="dialog-trigger"[^>]*>Closed dialog/)
	expect(section).not.toContain('Closed dialog panel')

	await hydrated(page)
	const nodes = await claimed(page, 'dialog')
	expect(nodes.count).toBeGreaterThanOrEqual(1)
	expect(nodes.connected).toBe(true)

	const trigger = page.getByRole('button', { name: 'Closed dialog' })
	await trigger.click()
	const closed = page.getByRole('dialog', { name: 'Closed dialog panel' })
	await expect(closed).toBeVisible()
	await page.keyboard.press('Escape')
	await expect(closed).toBeHidden()
	await expect(trigger).toBeFocused()
	expect(warnings).toEqual([])
})
