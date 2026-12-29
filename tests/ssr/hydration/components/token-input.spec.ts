import { expect, test } from '../diagnostics'
import { claimed, hydrated, serverSection, watchWarnings } from '../hydration'

// TokenInput (UI SDK): the server renders the editor with its text and token;
// hydrated, Backspace removes the token whole.
test('TokenInput: the server renders the text and the token; hydrated, Backspace removes it', async ({
	page,
	request,
}) => {
	const warnings = watchWarnings(page)
	const html = await serverSection(request, 'token-input')
	expect.soft(html).toMatch(/role="textbox"/)
	expect.soft(html).toContain('Inès')
	await hydrated(page)
	expect(await claimed(page, 'token-input')).toMatchObject({ connected: true })
	const section = page.getByTestId('hydration-token-input')
	const editor = section.getByRole('textbox', { name: 'Server message' })
	await editor.focus()
	await editor.evaluate((el) => {
		const range = document.createRange()
		range.selectNodeContents(el)
		range.collapse(false)
		const selection = getSelection()!
		selection.removeAllRanges()
		selection.addRange(range)
	})
	await page.keyboard.press('Backspace')
	await expect(editor).not.toContainText('Inès')
	expect(warnings).toEqual([])
})
