import { expect, test } from '../diagnostics'
import { claimed, hydrated, serverSection, watchWarnings } from '../hydration'

// Combobox (UI SDK): with `items` on the root the server renders the input
// with the chosen label and a chip per chosen value; hydrated, the input is
// claimed and filters.
test('Combobox: the server renders the chosen label and the chips; hydrated, it filters and picks', async ({
	page,
	request,
}) => {
	const warnings = watchWarnings(page)
	const html = await serverSection(request, 'combobox')
	expect
		.soft(html)
		.toMatch(/<input[^>]*role="combobox"[^>]*aria-expanded="false"/)
	expect.soft(html).toMatch(/value="Banana"/)
	expect.soft(html).toMatch(/data-slot="combobox-chip"[^>]*>(<[^>]*>)*Apple/)
	await hydrated(page)
	expect(await claimed(page, 'combobox')).toMatchObject({ connected: true })
	const section = page.getByTestId('hydration-combobox')
	const input = section.getByRole('combobox', {
		name: 'Server fruit',
		exact: true,
	})
	await expect(input).toHaveValue('Banana')
	await input.fill('che')
	await section.getByRole('option', { name: 'Cherry' }).click()
	await expect(input).toHaveValue('Cherry')
	expect(warnings).toEqual([])
})
