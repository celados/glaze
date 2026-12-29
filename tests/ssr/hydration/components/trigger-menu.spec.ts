import { expect, test } from '../diagnostics'
import { claimed, hydrated, serverSection, watchWarnings } from '../hydration'

// The UI SDK Trigger Menu (docs/ui-sdk-migration/components/trigger-menu.md):
// the server renders the field in its Field with no list; the client claims
// it, and a typed trigger opens the suggestions, which insert on Enter.
test('TriggerMenu hydrates closed; a typed trigger opens it and Enter inserts', async ({
	page,
	request,
}) => {
	const warnings = watchWarnings(page)
	const section = await serverSection(request, 'trigger-menu')
	expect(section).toMatch(/<textarea[^>]*data-slot="trigger-menu-input"/)
	expect(section).toContain('Trigger fixture')
	expect(section).not.toContain('Hollis fixture')

	await hydrated(page)
	const nodes = await claimed(page, 'trigger-menu')
	expect(nodes.count).toBeGreaterThanOrEqual(2)
	expect(nodes.connected).toBe(true)
	const field = page.getByRole('textbox', { name: 'Trigger fixture' })
	await field.click()
	await page.keyboard.type('@in')
	// The page holds every fixture: the list is the one named as the field.
	const list = page.getByRole('listbox', { name: 'Trigger fixture' })
	await expect(list.getByRole('option')).toHaveText(['Ines fixture'])
	await page.keyboard.press('Enter')
	await expect(field).toHaveValue('@Ines fixture ')
	await expect(list).toHaveCount(0)
	expect(warnings).toEqual([])
})
