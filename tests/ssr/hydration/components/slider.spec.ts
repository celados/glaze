import { expect, test } from '../diagnostics'
import {
	claimed,
	held,
	hydrated,
	hydrateNow,
	serverSection,
	watchWarnings,
} from '../hydration'

// Slider (UI SDK): the server renders the group, every thumb's range input at
// its place, the fill and the form input, so a form submits before hydration;
// the hydrated slider moves and its nodes are the server's.
test('Slider: the server renders thumbs, positions and the form input; hydrated, it moves', async ({
	page,
	request,
}) => {
	const warnings = watchWarnings(page)
	const html = await serverSection(request, 'slider')
	expect.soft(html).toMatch(/data-slot="slider"[^>]*role="group"/)
	expect.soft(html).toMatch(/<input[^>]*role="slider"[^>]*value="40"/)
	expect.soft(html).toMatch(/--slider-thumb-position:40%/)
	expect.soft(html).toMatch(/aria-label="Window minimum"/)
	expect.soft(html).toMatch(/aria-label="Window maximum"/)
	expect.soft(html).toMatch(/data-slot="slider-indicator"[^>]*width:50%/)
	expect.soft(html).toMatch(/<output[^>]*data-slot="slider-value"[^>]*>40</)
	expect
		.soft(html)
		.toMatch(
			/<input[^>]*data-slot="slider-input"[^>]*name="band"[^>]*value="10\/90"/,
		)
	await hydrated(page)
	expect(await claimed(page, 'slider')).toMatchObject({ connected: true })
	for (const name of ['Uncontrolled', 'Controlled']) {
		const thumb = page.getByRole('slider', { name, exact: true })
		const before = Number(await thumb.inputValue())
		await thumb.focus()
		await page.keyboard.press('ArrowRight')
		await expect(thumb).toHaveValue(String(before + 1))
	}
	expect(warnings).toEqual([])
})

// The form submits natively from the server HTML alone, and the same after
// hydration: a value submits its number, a range `start/end`, read-only
// submits, disabled does not, and `form` joins one from outside.
test('a slider form submits natively before and after hydration', async ({
	page,
}) => {
	const warnings = watchWarnings(page)
	const submitted: string[][][] = []
	await page.route('**/form-echo*', (route) => {
		submitted.push([...new URL(route.request().url()).searchParams])
		return route.fulfill({ contentType: 'text/html', body: '<p>saved</p>' })
	})
	const formData = () =>
		page.evaluate(() => [
			...new FormData(document.forms.namedItem('slider-prefs')!),
		])
	const expected = [
		['gain', '60'],
		['band', '10/90'],
		['fixed', '5'],
		['outside', '8'],
	]
	const save = async () => {
		const before = submitted.length
		await page.getByRole('button', { name: 'Save levels' }).click()
		await expect.poll(() => submitted.length).toBe(before + 1)
		return submitted.at(-1)
	}
	await held(page)
	expect(await formData()).toEqual(expected)
	expect(await save()).toEqual(expected)

	await held(page)
	await hydrateNow(page)
	expect(await formData()).toEqual(expected)
	await page.getByRole('slider', { name: 'Gain', exact: true }).focus()
	await page.keyboard.press('End')
	await page.getByRole('slider', { name: 'Fixed', exact: true }).focus()
	await page.keyboard.press('End')
	expect(await save()).toEqual([
		['gain', '100'],
		['band', '10/90'],
		['fixed', '5'],
		['outside', '8'],
	])
	expect(warnings).toEqual([])
})
