import { expect, test } from '../diagnostics'
import { claimed, hydrated, serverSection, watchWarnings } from '../hydration'

// Toggle (UI SDK): the server renders the buttons, their pressed state and the
// group's single tab stop; hydrated, they press.
test('Toggle: the server renders aria-pressed and the group; hydrated, it presses', async ({
	page,
	request,
}) => {
	const warnings = watchWarnings(page)
	const html = await serverSection(request, 'toggle')
	expect
		.soft(html)
		.toMatch(
			/<button[^>]*aria-pressed="true"[^>]*>(?:(?!<\/button>).)*Toggle controlled/s,
		)
	expect
		.soft(html)
		.toMatch(/<div[^>]*role="group"[^>]*aria-label="Toggle formatting"/)
	await hydrated(page)
	expect(await claimed(page, 'toggle')).toMatchObject({ connected: true })
	const uncontrolled = page.getByRole('button', { name: 'Toggle uncontrolled' })
	await uncontrolled.click()
	await expect(uncontrolled).toHaveAttribute('aria-pressed', 'true')
	const controlled = page.getByRole('button', { name: 'Toggle controlled' })
	await controlled.click()
	await expect(controlled).toHaveAttribute('aria-pressed', 'false')
	const bold = page.getByRole('button', { name: 'Toggle bold' })
	await bold.click()
	await expect(bold).toHaveAttribute('aria-pressed', 'true')
	await expect(
		page.getByRole('button', { name: 'Toggle italic' }),
	).toHaveAttribute('aria-pressed', 'true')
	expect(warnings).toEqual([])
})
