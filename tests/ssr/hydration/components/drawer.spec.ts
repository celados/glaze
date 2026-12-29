import { expect, test } from '../diagnostics'
import { claimed, hydrated, serverSection, watchWarnings } from '../hydration'

// The UI SDK Drawer (docs/ui-sdk-migration/components/drawer.md): closed, the
// server renders only the trigger; the client claims it and opens the sheet.
test('Drawer hydrates closed and opens', async ({ page, request }) => {
	const warnings = watchWarnings(page)
	const section = await serverSection(request, 'drawer')
	expect(section).toMatch(/data-slot="drawer-trigger"[^>]*>Open drawer fixture/)
	expect(section).not.toContain('Drawer fixture<')

	await hydrated(page)
	const nodes = await claimed(page, 'drawer')
	expect(nodes.count).toBeGreaterThanOrEqual(1)
	expect(nodes.connected).toBe(true)
	const trigger = page.getByRole('button', { name: 'Open drawer fixture' })
	await trigger.click()
	const sheet = page.getByRole('dialog', { name: 'Drawer fixture' })
	await expect(sheet).toBeVisible()
	await sheet.getByRole('button', { name: 'Done' }).click()
	await expect(sheet).toBeHidden()
	await expect(trigger).toBeFocused()
	expect(warnings).toEqual([])
})
