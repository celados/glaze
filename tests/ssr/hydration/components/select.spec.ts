import { expect, test } from '../diagnostics'
import {
	claimed,
	held,
	hydrated,
	hydrateNow,
	serverSection,
	watchWarnings,
} from '../hydration'

// The UI SDK Select (docs/ui-sdk-migration/components/select.md, "Server HTML").
// With `items` on the root, the server HTML shows the chosen label; with
// composed rows only, it shows the value key until the rows mount (Solid cannot
// read composed children before they render). Open by default, the list and
// its options are in the server HTML. The client claims the server nodes, the
// open list among them, and stays live.
test('Select: server HTML with items and composed rows, hydrated', async ({
	page,
	request,
}) => {
	const warnings = watchWarnings(page)
	const section = await serverSection(request, 'select')
	const trigger = (label: string) => {
		const at = section.indexOf(`aria-label="${label}"`)
		return section.slice(
			section.lastIndexOf('<button', at),
			section.indexOf('</button>', at),
		)
	}
	expect(trigger('Data select')).toMatch(/role="combobox"/)
	expect(trigger('Data select')).toMatch(/aria-expanded="false"/)
	expect(trigger('Data select')).toContain('>Banana<')
	// Composed rows only: the value key, not the label.
	expect(trigger('Composed select')).toContain('>banana<')
	expect(trigger('Composed select')).not.toContain('Banana')
	// Nothing chosen and no placeholder given: Glaze's default placeholder.
	expect(trigger('Empty')).toContain('>Select…<')
	// Open by default: the listbox and its chosen option are in the server HTML.
	expect(trigger('Open select')).toMatch(/aria-expanded="true"/)
	expect(section).toMatch(
		/role="listbox"[^>]*>(?:(?!role="listbox").)*aria-selected="true"[^>]*>(?:(?!<\/div>).)*Cherry/s,
	)

	await hydrated(page)
	const nodes = await claimed(page, 'select')
	expect(nodes.count).toBeGreaterThanOrEqual(10)
	expect(nodes.connected).toBe(true)
	// The server's open list is among the claimed nodes, and stays open.
	expect(
		await page.evaluate(
			() =>
				(
					window as unknown as {
						hydrationFixture: { original: Record<string, Element[]> }
					}
				).hydrationFixture.original.select!.filter(
					(node) => node.getAttribute('data-slot') === 'select-content',
				).length,
		),
	).toBe(1)
	const open = page.getByRole('listbox', { name: 'Open select' })
	await expect(open).toBeVisible()
	await expect(open.getByRole('option', { name: 'Cherry' })).toHaveAttribute(
		'aria-selected',
		'true',
	)
	// Mounted, the composed select knows its label.
	await expect(
		page.getByRole('combobox', { name: 'Composed select' }),
	).toContainText('Banana')
	const data = page.getByRole('combobox', { name: 'Data select' })
	await data.click()
	await page
		.getByRole('listbox', { name: 'Data select' })
		.getByRole('option', { name: 'Cherry' })
		.click()
	await expect(data).toContainText('Cherry')
	await expect(data).toBeFocused()
	expect(warnings).toEqual([])
})

// A form of selects submits natively before hydration, from the server HTML
// (UI SDK renders each select's form input on the server), and after it:
// disabled submits nothing, read-only submits, multiple submits each value, an
// empty select submits an empty value, and `form` joins one outside the form.
test('a select form submits natively before and after hydration', async ({
	page,
}) => {
	const submitted: string[][][] = []
	await page.route('**/form-echo*', (route) => {
		submitted.push([...new URL(route.request().url()).searchParams])
		return route.fulfill({ contentType: 'text/html', body: '<p>saved</p>' })
	})
	const formData = () =>
		page.evaluate(() => [
			...new FormData(document.forms.namedItem('select-prefs')!),
		])
	const save = async () => {
		const before = submitted.length
		await page.getByRole('button', { name: 'Save fruit' }).click()
		await expect.poll(() => submitted.length).toBe(before + 1)
		return submitted.at(-1)
	}
	const expected = [
		['fruit', 'apple'],
		['empty', ''],
		['kept', 'cherry'],
		['many', 'apple'],
		['many', 'cherry'],
		['outside', 'banana'],
	]
	await held(page)
	expect(await formData()).toEqual(expected)
	expect(await save()).toEqual(expected)

	await held(page)
	await hydrateNow(page)
	expect(await formData()).toEqual(expected)
	const fruit = page.getByRole('combobox', { name: 'Fruit', exact: true })
	await fruit.click()
	await page
		.getByRole('listbox', { name: 'Fruit', exact: true })
		.getByRole('option', { name: 'Banana' })
		.click()
	await expect(fruit).toContainText('Banana')
	expect(await save()).toEqual([['fruit', 'banana'], ...expected.slice(1)])
})

// The form rules a native select keeps, from the server HTML before hydration
// and again after it: an outside `<label for>` names the trigger, `required`
// blocks an empty submission, a disabled fieldset disables the trigger and drops
// its value, and reset restores the defaults. Choosing a value needs the client
// (docs/ui-sdk-migration/components/select.md, "Before hydration").
test('select form rules hold before and after hydration: label, required, disabled fieldset, reset', async ({
	page,
}) => {
	watchWarnings(page)
	const formData = () =>
		page.evaluate(() => [
			...new FormData(document.forms.namedItem('select-rules')!),
		])
	/** Submits as the submit button does; whether the form's `submit` fired. */
	const submits = () =>
		page.evaluate(() => {
			const form = document.forms.namedItem('select-rules')!
			let fired = false
			form.addEventListener(
				'submit',
				(event) => {
					fired = true
					event.preventDefault()
				},
				{ once: true },
			)
			form.requestSubmit(form.querySelector('button[type="submit"]'))
			return fired
		})
	const defaults = [
		['labelled', 'cherry'],
		['needed', ''],
	]
	const labelled = page.getByRole('combobox', {
		name: 'Labelled fruit',
		exact: true,
	})
	const rules = async () => {
		await expect(labelled).toContainText('Cherry')
		await expect(page.getByRole('combobox', { name: 'Fenced' })).toBeDisabled()
		expect(await formData()).toEqual(defaults)
		expect(
			await page.evaluate(
				() =>
					document.forms.namedItem('select-rules')!.checkValidity() === false,
			),
		).toBe(true)
		expect(await submits()).toBe(false)
		await page.getByRole('button', { name: 'Reset fruit' }).click()
		expect(await formData()).toEqual(defaults)
		await expect(labelled).toContainText('Cherry')
	}

	await held(page)
	await rules()

	await held(page)
	await hydrateNow(page)
	await rules()
	// Hydrated: a choice changes the form, reset brings the default back, and a
	// chosen required select lets the form submit.
	await labelled.click()
	await page
		.getByRole('listbox', { name: 'Labelled fruit' })
		.getByRole('option', { name: 'Banana' })
		.click()
	expect(await formData()).toEqual([['labelled', 'banana'], defaults[1]])
	await page.getByRole('button', { name: 'Reset fruit' }).click()
	expect(await formData()).toEqual(defaults)
	await expect(labelled).toContainText('Cherry')
	const needed = page.getByRole('combobox', { name: 'Needed' })
	await needed.click()
	await page
		.getByRole('listbox', { name: 'Needed' })
		.getByRole('option', { name: 'Apple' })
		.click()
	expect(await submits()).toBe(true)
})
