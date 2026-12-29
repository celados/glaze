import { expect, test } from '../diagnostics'
import { claimed, hydrated, serverSection, watchWarnings } from '../hydration'

// Field Set (UI SDK): the server renders a native, disabled `<fieldset>` named
// by its `<legend>`, so it is named and disabled before scripts run;
// hydrated, `disabled` follows the signal.
test('FieldSet: the server renders a disabled fieldset with its legend; hydrated, it enables', async ({
	page,
	request,
}) => {
	const warnings = watchWarnings(page)
	const html = await serverSection(request, 'fieldset')
	expect.soft(html).toMatch(/<fieldset[^>]*disabled/)
	expect.soft(html).toMatch(/<legend[^>]*>Billing address<\/legend>/)
	await hydrated(page)
	expect(await claimed(page, 'fieldset')).toMatchObject({ connected: true })
	const section = page.getByTestId('fieldsets')
	const street = section.getByRole('textbox', { name: 'Billing street' })
	await expect(street).toBeDisabled()
	await section.getByRole('button', { name: 'Toggle billing' }).click()
	await expect(street).toBeEnabled()
	await expect(
		section.getByRole('group', { name: 'Billing address' }),
	).toBeVisible()
	expect(warnings).toEqual([])
})
