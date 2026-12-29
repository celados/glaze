import { expect, test } from '../diagnostics'
import {
	claimed,
	held,
	hydrated,
	hydrateNow,
	serverSection,
	watchWarnings,
} from '../hydration'

// Field (UI SDK): the server writes the label's `for`, the control's
// `aria-labelledby` / `aria-describedby`, and an error the app marks invalid,
// so the field reads right before hydration; the hydrated field keeps those
// nodes and follows the app's state.
test('Field: the server wires label, description and error; hydrated, the error follows the app', async ({
	page,
	request,
}) => {
	const warnings = watchWarnings(page)
	const html = await serverSection(request, 'field')
	expect
		.soft(html)
		.toMatch(/<label[^>]*data-slot="field-label"[^>]*for="[^"]+"/)
	expect
		.soft(html)
		.toMatch(/<input[^>]*data-slot="field-control"[^>]*aria-labelledby="[^"]+"/)
	expect.soft(html).toMatch(/aria-describedby="[^"]+"/)
	expect
		.soft(html)
		.toMatch(/data-slot="field-error"[^>]*>That handle is taken\./)
	expect.soft(html).toMatch(/aria-invalid="true"/)

	// Before hydration: the names and descriptions already hold.
	await held(page)
	await expect(
		page.getByRole('textbox', { name: 'Email' }),
	).toHaveAccessibleDescription('We only use it for receipts.')
	// The error describes its control from the server HTML (UI SDK 0.1.0-beta.7,
	// docs/ui-sdk-migration/upstream/field-server-error-id.issue.md).
	await expect(
		page.getByRole('textbox', { name: 'Handle' }),
	).toHaveAccessibleDescription('That handle is taken.')

	await hydrated(page)
	await expect(
		page.getByRole('textbox', { name: 'Handle' }),
	).toHaveAccessibleDescription('That handle is taken.')
	expect(await claimed(page, 'field')).toMatchObject({ connected: true })
	const handle = page.getByRole('textbox', { name: 'Handle' })
	await expect(handle).toHaveAttribute('aria-invalid', 'true')
	await handle.press('End')
	await handle.pressSequentially('x')
	await expect(handle).not.toHaveAttribute('aria-invalid', 'true')
	await expect(page.getByText('That handle is taken.')).toHaveCount(0)
	await expect(
		page.getByRole('switch', { name: 'Two-factor authentication' }),
	).toHaveAttribute('aria-checked', 'true')
	expect(warnings).toEqual([])
})

// A form of fields submits natively before hydration, from the server HTML
// alone, and the same after: each control under the field's `name`, the
// disabled field left out, the switch's form input in.
test('a form of fields submits natively before and after hydration', async ({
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
			...new FormData(document.forms.namedItem('field-prefs')!),
		])
	const save = async () => {
		const before = submitted.length
		await page.getByRole('button', { name: 'Save fields' }).click()
		await expect.poll(() => submitted.length).toBe(before + 1)
		return submitted.at(-1)
	}
	const expected = [
		['city', 'Lisbon'],
		['mfa', 'on'],
	]

	await held(page)
	expect(await formData()).toEqual(expected)
	expect(await save()).toEqual(expected)

	await held(page)
	await hydrateNow(page)
	expect(await formData()).toEqual(expected)
	await page.getByText('Two-factor authentication', { exact: true }).click()
	await page.getByRole('textbox', { name: 'City' }).fill('Porto')
	expect(await save()).toEqual([['city', 'Porto']])
	expect(warnings).toEqual([])
})
