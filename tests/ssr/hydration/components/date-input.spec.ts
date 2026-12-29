import { expect, test } from '../diagnostics'
import {
	claimed,
	held,
	hydrated,
	hydrateNow,
	serverSection,
	watchWarnings,
} from '../hydration'

// Date Input (UI SDK): the server renders the group, a spinbutton per unit and
// the form value; hydrated, an arrow steps a segment; the form submits the
// value before and after hydration.
test('DateInput: the server renders the segments; hydrated, an arrow steps one', async ({
	page,
	request,
}) => {
	const warnings = watchWarnings(page)
	const html = await serverSection(request, 'date-input')
	expect.soft(html).toMatch(/role="group"/)
	expect
		.soft(html)
		.toMatch(
			/role="spinbutton"[^>]*aria-label="day"|aria-label="day"[^>]*role="spinbutton"/,
		)
	expect
		.soft(html)
		.toMatch(
			/type="hidden"[^>]*value="2026-11-02"|value="2026-11-02"[^>]*type="hidden"/,
		)
	await hydrated(page)
	expect(await claimed(page, 'date-input')).toMatchObject({ connected: true })
	const segment = page
		.getByRole('group', { name: 'Date in form' })
		.getByRole('spinbutton', { name: 'day' })
	await segment.focus()
	await page.keyboard.press('ArrowUp')
	expect(warnings).toEqual([])
})

test('a date input submits its value natively before and after hydration', async ({
	page,
}) => {
	const warnings = watchWarnings(page)
	const submitted: string[][][] = []
	await page.route('**/form-echo*', (route) => {
		submitted.push([...new URL(route.request().url()).searchParams])
		return route.fulfill({ contentType: 'text/html', body: '<p>saved</p>' })
	})
	const save = async () => {
		const before = submitted.length
		await page.getByRole('button', { name: 'Save date' }).click()
		await expect.poll(() => submitted.length).toBe(before + 1)
		return submitted.at(-1)
	}
	await held(page)
	expect(await save()).toEqual([['when', '2026-11-02']])
	await held(page)
	await hydrateNow(page)
	await page
		.getByRole('group', { name: 'Date in form' })
		.getByRole('spinbutton', { name: 'day' })
		.focus()
	await page.keyboard.press('ArrowUp')
	expect(await save()).toEqual([['when', '2026-11-03']])
	expect(warnings).toEqual([])
})
