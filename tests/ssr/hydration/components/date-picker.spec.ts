import { expect, test } from '../diagnostics'
import { claimed, hydrated, serverSection, watchWarnings } from '../hydration'

// Date Picker (UI SDK): the server renders the formatted date and the hidden
// form input; hydrated, the trigger opens the calendar and a pick commits.
test('DatePicker: the server renders the date and its form input; hydrated, a pick commits', async ({
	page,
	request,
}) => {
	const warnings = watchWarnings(page)
	const html = await serverSection(request, 'date-picker')
	expect.soft(html).toMatch(/value="10\/14\/2026"/)
	expect
		.soft(html)
		.toMatch(
			/name="due"[^>]*value="2026-10-14"|value="2026-10-14"[^>]*name="due"/,
		)
	await hydrated(page)
	expect(await claimed(page, 'date-picker')).toMatchObject({ connected: true })
	await page.getByRole('button', { name: /^Choose date/ }).click()
	await page
		.getByTestId('date-pickers')
		.getByRole('gridcell', { name: 'Tuesday, October 20, 2026' })
		.click()
	await expect(page.getByTestId('date-picker-value')).toHaveText('2026-10-20')
	await expect(page.getByRole('textbox', { name: 'Due date' })).toHaveValue(
		'10/20/2026',
	)
	expect(warnings).toEqual([])
})
