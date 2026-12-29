import { expect, test } from '../diagnostics'
import {
	claimed,
	held,
	hydrated,
	hydrateNow,
	serverSection,
	watchWarnings,
} from '../hydration'

// Switch (UI SDK): the server renders the role, the state and the form input,
// so a form submits before hydration; the hydrated switch toggles.
test('Switch: the server renders role, state and form input; hydrated, it toggles', async ({
	page,
	request,
}) => {
	const warnings = watchWarnings(page)
	const html = await serverSection(request, 'switch')
	expect.soft(html).toMatch(/<button[^>]*role="switch"[^>]*aria-checked="true"/)
	expect.soft(html).toMatch(/<input[^>]*data-slot="switch-input"/)
	await hydrated(page)
	expect(await claimed(page, 'switch')).toMatchObject({ connected: true })
	const uncontrolled = page.getByRole('switch', {
		name: 'Uncontrolled',
		exact: true,
	})
	await uncontrolled.click()
	await expect(uncontrolled).toHaveAttribute('aria-checked', 'true')
	const controlled = page.getByRole('switch', {
		name: 'Controlled',
		exact: true,
	})
	await controlled.click()
	await expect(controlled).toHaveAttribute('aria-checked', 'false')
	expect(warnings).toEqual([])
})

// A form of switches submits natively before hydration, from the server HTML
// alone (UI SDK renders each switch's form input on the server), and the same
// after hydration: on and read-only submit their value, off and disabled
// submit nothing, and a switch outside the form joins it through `form`.
test('a switch form submits natively before and after hydration', async ({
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
			...new FormData(document.forms.namedItem('switch-prefs')!),
		])
	const expected = [
		['sync', 'on'],
		['managed', 'managed'],
		['outside', 'yes'],
	]
	const save = async () => {
		const before = submitted.length
		await page.getByRole('button', { name: 'Save preferences' }).click()
		await expect.poll(() => submitted.length).toBe(before + 1)
		return submitted.at(-1)
	}

	// Before hydration: the server HTML alone.
	await held(page)
	expect(await formData()).toEqual(expected)
	expect(await save()).toEqual(expected)

	// After hydration: the same form, and a toggle shows up in it.
	await held(page)
	await hydrateNow(page)
	expect(await formData()).toEqual(expected)
	await page.getByRole('switch', { name: 'Sync off', exact: true }).click()
	await page
		.getByRole('switch', { name: 'Sync read-only', exact: true })
		.click()
	await expect(
		page.getByRole('switch', { name: 'Sync read-only', exact: true }),
	).toHaveAttribute('aria-checked', 'true')
	expect(await save()).toEqual([
		['sync', 'on'],
		['paused', 'on'],
		['managed', 'managed'],
		['outside', 'yes'],
	])
	expect(warnings).toEqual([])
})
