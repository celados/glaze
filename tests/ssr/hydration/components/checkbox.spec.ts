import { expect, test } from '../diagnostics'
import {
	claimed,
	held,
	hydrated,
	hydrateNow,
	serverSection,
	watchWarnings,
} from '../hydration'

// Checkbox (UI SDK): the server renders the role, the state (mixed included),
// the drawn marks of a checked box and the form input, so a form submits
// before hydration; the hydrated checkbox toggles.
test('Checkbox: the server renders role, state, marks and form input; hydrated, it toggles', async ({
	page,
	request,
}) => {
	const warnings = watchWarnings(page)
	const html = await serverSection(request, 'checkbox')
	expect
		.soft(html)
		.toMatch(/<button[^>]*role="checkbox"[^>]*aria-checked="true"/)
	expect
		.soft(html)
		.toMatch(/<button[^>]*role="checkbox"[^>]*aria-checked="mixed"/)
	expect.soft(html).toMatch(/<span[^>]*data-slot="checkbox-indicator"/)
	expect.soft(html).toMatch(/data-mark="indeterminate"/)
	expect.soft(html).toMatch(/<input[^>]*data-slot="checkbox-input"/)
	await hydrated(page)
	expect(await claimed(page, 'checkbox')).toMatchObject({ connected: true })
	const uncontrolled = page.getByRole('checkbox', {
		name: 'Uncontrolled',
		exact: true,
	})
	await uncontrolled.click()
	await expect(uncontrolled).toBeChecked()
	const controlled = page.getByRole('checkbox', {
		name: 'Controlled',
		exact: true,
	})
	await controlled.click()
	await expect(controlled).not.toBeChecked()
	// The parent's state is right from the server on (allValues), and it
	// checks the group once hydrated.
	const parent = page.getByRole('checkbox', { name: 'Both letters' })
	await expect(parent).toBeChecked({ indeterminate: true })
	await parent.click()
	await expect(
		page.getByRole('checkbox', { name: 'Letter B', exact: true }),
	).toBeChecked()
	expect(warnings).toEqual([])
})

test('the server HTML shows a checked box drawn: its tick is not erased', async ({
	page,
}) => {
	await held(page)
	const bare = page.locator('[aria-label="Bare"] [data-mark="check"] path')
	await expect(bare).toHaveCount(1)
	expect(
		await bare.evaluate((node) => getComputedStyle(node).strokeDashoffset),
	).toMatch(/^0(px)?$/)
})

// A form of checkboxes submits natively before hydration, from the server
// HTML alone, and the same after hydration: checked and read-only submit
// their value, unchecked, mixed and disabled submit nothing, and a checkbox
// outside the form joins it through `form`.
test('a checkbox form submits natively before and after hydration', async ({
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
			...new FormData(document.forms.namedItem('checkbox-prefs')!),
		])
	const expected = [
		['on', 'on'],
		['managed', 'managed'],
		['outside', 'yes'],
	]
	const save = async () => {
		const before = submitted.length
		await page.getByRole('button', { name: 'Save boxes' }).click()
		await expect.poll(() => submitted.length).toBe(before + 1)
		return submitted.at(-1)
	}

	await held(page)
	expect(await formData()).toEqual(expected)
	expect(await save()).toEqual(expected)

	await held(page)
	await hydrateNow(page)
	expect(await formData()).toEqual(expected)
	await page.getByRole('checkbox', { name: 'Box off', exact: true }).click()
	await page
		.getByRole('checkbox', { name: 'Box read-only', exact: true })
		.click()
	await expect(
		page.getByRole('checkbox', { name: 'Box read-only', exact: true }),
	).toBeChecked()
	expect(await save()).toEqual([
		['on', 'on'],
		['off', 'on'],
		['managed', 'managed'],
		['outside', 'yes'],
	])
	expect(warnings).toEqual([])
})

// A choice card renders one label (the card) from the server on: the title is
// a `<span>` that names the checkbox (`aria-labelledby`) and the description
// describes it, before and after hydration; a press on the title toggles once.
test('a choice card: one label in the server HTML; name and description before and after hydration', async ({
	page,
	request,
}) => {
	const warnings = watchWarnings(page)
	const section = await serverSection(request, 'checkbox')
	const html = section.slice(section.indexOf('data-testid="checkbox-card"'))
	expect(html).toMatch(/^data-testid="checkbox-card"/)
	expect((html.match(/<label\b/g) ?? []).length).toBe(1)
	expect(html).toMatch(/<span[^>]*data-slot="field-label"[^>]*>Email digest</)
	expect(html).not.toMatch(/<(div|p)\b/)
	const card = page.getByTestId('checkbox-card')
	const digest = card.getByRole('checkbox', {
		name: 'Email digest',
		exact: true,
	})
	const named = async () => {
		await expect(digest).toHaveAccessibleName('Email digest')
		await expect(digest).toHaveAccessibleDescription('A summary every Monday.')
		expect(await card.locator('label').count()).toBe(1)
		expect(await card.locator('label label').count()).toBe(0)
	}
	await held(page)
	await named()
	await hydrateNow(page)
	await named()
	await card.getByText('Email digest', { exact: true }).click()
	await expect(digest).toBeChecked()
	await card.getByText('A summary every Monday.').click()
	await expect(digest).not.toBeChecked()
	expect(warnings).toEqual([])
})
