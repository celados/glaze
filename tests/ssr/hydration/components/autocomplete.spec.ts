import { expect, test } from '../diagnostics'
import { claimed, hydrated, serverSection, watchWarnings } from '../hydration'

// Autocomplete (UI SDK): the server renders the input with its text; hydrated,
// typing suggests and a suggestion fills the text in.
test('Autocomplete: the server renders the text; hydrated, it suggests', async ({
	page,
	request,
}) => {
	const warnings = watchWarnings(page)
	const html = await serverSection(request, 'autocomplete')
	expect.soft(html).toMatch(/<input[^>]*role="combobox"/)
	expect.soft(html).toMatch(/value="Lyon"/)
	await hydrated(page)
	expect(await claimed(page, 'autocomplete')).toMatchObject({ connected: true })
	const section = page.getByTestId('hydration-autocomplete')
	const input = section.getByRole('combobox', { name: 'Server city' })
	await input.fill('Lo')
	await section.getByRole('option', { name: 'London' }).click()
	await expect(input).toHaveValue('London')
	expect(warnings).toEqual([])
})
