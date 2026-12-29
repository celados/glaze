import { expect, test } from '../diagnostics'
import { claimed, hydrated, serverSection, watchWarnings } from '../hydration'

// Color Picker (UI SDK): the server renders the field with the color, the
// thumbs in place and the form input; hydrated, a preset picks.
test('ColorPicker: the server renders the color, the format menu and its form input; hydrated, a preset picks and the popover opens', async ({
	page,
	request,
}) => {
	const warnings = watchWarnings(page)
	const html = await serverSection(request, 'color-picker')
	expect.soft(html).toMatch(/value="#0ea5e9"/)
	expect.soft(html).toMatch(/name="brand"/)
	expect.soft(html).toMatch(/role="slider"/)
	expect.soft(html).toMatch(/aria-label="Format HEX"/)
	expect.soft(html).toMatch(/aria-label="Custom color"/)
	expect.soft(html).toMatch(/name="background"/)
	await hydrated(page)
	expect(await claimed(page, 'color-picker')).toMatchObject({ connected: true })
	const section = page.getByTestId('color-pickers')
	await section.getByRole('option', { name: 'vivid red' }).click()
	await expect(page.getByTestId('color-picker-value')).toHaveText('#ef4444')
	await expect(section.getByRole('textbox', { name: 'Hex' })).toHaveValue(
		'#ef4444',
	)
	await section.getByRole('button', { name: 'Custom color' }).click()
	await expect(page.getByRole('dialog', { name: 'Custom color' })).toBeVisible()
	expect(warnings).toEqual([])
})
