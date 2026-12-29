import { expect, test } from '../diagnostics'
import { claimed, hydrated, serverSection, watchWarnings } from '../hydration'

// Calendar (UI SDK): the server renders the grid with the selected day and
// today (from the `today` prop: the server does not know the client's day);
// hydrated, a press selects.
test('Calendar: the server renders the month grid; hydrated, a press selects a day', async ({
	page,
	request,
}) => {
	const warnings = watchWarnings(page)
	const html = await serverSection(request, 'calendar')
	expect.soft(html).toMatch(/role="grid"[^>]*aria-label="October 2026"/)
	expect
		.soft(html)
		.toMatch(
			/aria-label="Wednesday, October 14, 2026"[^>]*aria-selected="true"/,
		)
	expect.soft(html).toMatch(/aria-current="date"/)
	await hydrated(page)
	expect(await claimed(page, 'calendar')).toMatchObject({ connected: true })
	const day = page
		.getByTestId('calendars')
		.locator('> :first-child')
		.getByRole('gridcell', { name: 'Tuesday, October 20, 2026' })
	await day.click()
	await expect(day).toHaveAttribute('aria-selected', 'true')
	expect(warnings).toEqual([])
})

// A prop given as a conditional expression with a call (`cellSize={auto ?
// undefined : Number(size)}`) compiles to a memo created at each read. The
// calendar derives its look once, so the day cells read no prop and the
// server and client agree on every hydration id.
test('Calendar: a conditional-expression prop hydrates without a key miss and still updates', async ({
	page,
}) => {
	const warnings = watchWarnings(page)
	await hydrated(page)
	const calendar = page.getByTestId('conditional')
	const day = calendar.getByRole('gridcell', {
		name: 'Tuesday, October 20, 2026',
	})
	const width = () => day.evaluate((node) => node.getBoundingClientRect().width)
	const before = await width()
	await page.getByRole('button', { name: 'Cell size 44' }).click()
	await expect.poll(width).toBe(44)
	expect(before).not.toBe(44)
	await day.click()
	await expect(day).toHaveAttribute('aria-selected', 'true')
	expect(warnings).toEqual([])
})
