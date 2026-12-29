import { expect, test } from '../diagnostics'
import { claimed, hydrated, serverSection, watchWarnings } from '../hydration'

// InputMessage: the server renders the named field with its value and the send
// button; hydrated, Enter sends and the field empties.
test('InputMessage: the server renders the field and Send; hydrated, Enter sends', async ({
	page,
	request,
}) => {
	const warnings = watchWarnings(page)
	const html = await serverSection(request, 'input-message')
	expect.soft(html).toMatch(/<textarea[^>]*aria-label="Message"/)
	expect.soft(html).toContain('Draft from the server')
	expect.soft(html).toMatch(/<button[^>]*aria-label="Send"/)
	await hydrated(page)
	expect(await claimed(page, 'input-message')).toMatchObject({
		connected: true,
	})
	const field = page
		.getByTestId('composer')
		.getByRole('textbox', { name: 'Message', exact: true })
	await expect(field).toHaveValue('Draft from the server')
	await field.press('Enter')
	await expect(page.getByTestId('composer-sent')).toHaveText(
		'Draft from the server',
	)
	await expect(field).toHaveValue('')
	expect(warnings).toEqual([])
})
