import { expect, test } from '../diagnostics'
import { claimed, hydrated, serverSection, watchWarnings } from '../hydration'

// Command (UI SDK): the server renders the field and every command; hydrated,
// typing filters.
test('Command: the server renders the field and the commands; hydrated, it filters', async ({
	page,
	request,
}) => {
	const warnings = watchWarnings(page)
	const html = await serverSection(request, 'command')
	expect.soft(html).toMatch(/<input[^>]*role="combobox"/)
	expect.soft(html).toContain('Duplicate')
	await hydrated(page)
	expect(await claimed(page, 'command')).toMatchObject({ connected: true })
	const section = page
		.getByTestId('hydration-command')
		.locator('[data-slot="command"]')
		.first()
	await section.getByRole('combobox', { name: 'Server commands' }).fill('arch')
	await expect(section.getByRole('option')).toHaveCount(1)
	await expect(section.getByRole('option')).toHaveAccessibleName('Archive')
	expect(warnings).toEqual([])
})

// The header rows: a tab row and a filter bar under it hydrate without a key
// miss, and a tab click still switches.
test('Command: a tab row and a filter bar under it hydrate cleanly', async ({
	page,
	request,
}) => {
	const warnings = watchWarnings(page)
	const html = await serverSection(request, 'command')
	expect.soft(html).toContain('role="tablist"')
	await hydrated(page)
	const section = page.getByTestId('hydration-command')
	await expect(section.getByRole('combobox', { name: 'Type' })).toContainText(
		'Any type',
	)
	await section.getByRole('tab', { name: 'Files' }).click()
	await expect(section.getByRole('tab', { name: 'Files' })).toHaveAttribute(
		'aria-selected',
		'true',
	)
	expect(warnings).toEqual([])
})
