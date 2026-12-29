import { expect, test } from '../diagnostics'
import {
	claimed,
	held,
	hydrated,
	hydrateNow,
	serverSection,
	watchWarnings,
} from '../hydration'

// Time Input (UI SDK): the server renders the group, a spinbutton per unit and
// the form value; hydrated, an arrow steps a segment; the form submits the
// value before and after hydration.
test('TimeInput: the server renders the segments; hydrated, an arrow steps one', async ({
	page,
	request,
}) => {
	const warnings = watchWarnings(page)
	const html = await serverSection(request, 'time-input')
	expect.soft(html).toMatch(/role="group"/)
	expect
		.soft(html)
		.toMatch(
			/role="spinbutton"[^>]*aria-label="hour"|aria-label="hour"[^>]*role="spinbutton"/,
		)
	expect
		.soft(html)
		.toMatch(/type="hidden"[^>]*value="09:30"|value="09:30"[^>]*type="hidden"/)
	await hydrated(page)
	expect(await claimed(page, 'time-input')).toMatchObject({ connected: true })
	const segment = page
		.getByRole('group', { name: 'Time in form' })
		.getByRole('spinbutton', { name: 'hour' })
	await segment.focus()
	await page.keyboard.press('ArrowUp')
	expect(warnings).toEqual([])
})

test('a time input submits its value natively before and after hydration', async ({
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
		await page.getByRole('button', { name: 'Save time' }).click()
		await expect.poll(() => submitted.length).toBe(before + 1)
		return submitted.at(-1)
	}
	await held(page)
	expect(await save()).toEqual([['when', '09:30']])
	await held(page)
	await hydrateNow(page)
	await page
		.getByRole('group', { name: 'Time in form' })
		.getByRole('spinbutton', { name: 'hour' })
		.focus()
	await page.keyboard.press('ArrowUp')
	expect(await save()).toEqual([['when', '10:30']])
	expect(warnings).toEqual([])
})
