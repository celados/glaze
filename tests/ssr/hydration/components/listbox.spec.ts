import { expect, test } from '../diagnostics'
import { claimed, hydrated, serverSection, watchWarnings } from '../hydration'

// Listbox (UI SDK): the server renders the named list, its options and the
// chosen one; hydrated, a press chooses another.
test('Listbox: the server renders the options and the selection; hydrated, a press chooses', async ({
	page,
	request,
}) => {
	const warnings = watchWarnings(page)
	const html = await serverSection(request, 'listbox')
	expect
		.soft(html)
		.toMatch(
			/role="listbox"[^>]*aria-label="Server topics"|aria-label="Server topics"[^>]*role="listbox"/,
		)
	expect
		.soft(html)
		.toMatch(
			/role="option"[^>]*aria-selected="true"[^>]*>(<[^>]*>)*Mentions|aria-selected="true"[^>]*role="option"/,
		)
	await hydrated(page)
	expect(await claimed(page, 'listbox')).toMatchObject({ connected: true })
	const section = page.getByTestId('hydration-listbox')
	await section.getByRole('option', { name: 'Billing' }).click()
	await expect(
		section.getByRole('option', { name: 'Billing' }),
	).toHaveAttribute('aria-selected', 'true')
	expect(warnings).toEqual([])
})
