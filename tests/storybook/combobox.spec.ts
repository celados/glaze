import { expect, test, type Page } from '@playwright/test'

import { detachedElements, skipOnDevServer } from './leaks'
import { collectErrors, openStory, switchStory } from './story'

// The Combobox on UI SDK (docs/ui-sdk-migration/components/combobox.md): what
// a user and assistive technology observe, against UI SDK's contract. Keyboard,
// focus and ARIA scenarios as data are in tests/conformance/combobox.contract.ts.

/** Opens a story through a helper that fails on page errors. */
async function open(page: Page, id: string) {
	const errors = collectErrors(page)
	await openStory(page, `fluid-combobox--${id}`)
	return errors
}

const expanded = (page: Page, name: string) =>
	expect(page.getByRole('combobox', { name, exact: true })).toHaveAttribute(
		'aria-expanded',
		'true',
	)
const collapsed = (page: Page, name: string) =>
	expect(page.getByRole('combobox', { name, exact: true })).toHaveAttribute(
		'aria-expanded',
		'false',
	)

test('single: typing filters and marks the match, the keyboard picks, the input shows the label', async ({
	page,
}) => {
	const errors = await open(page, 'basic')
	const input = page.getByRole('combobox', { name: 'Framework' })
	await input.click()
	await input.fill('st')
	await expanded(page, 'Framework')
	const list = page.getByRole('listbox')
	await expect(list.getByRole('option')).toHaveText(['Astro', 'SolidStart'])
	await expect(
		list.getByRole('option', { name: 'Astro' }).locator('mark'),
	).toHaveText('st')
	await input.press('ArrowDown')
	await input.press('ArrowDown')
	await input.press('Enter')
	await collapsed(page, 'Framework')
	await expect(input).toHaveValue('SolidStart')
	await expect(input).toBeFocused()
	// Nothing matches: the empty line, no rows.
	await input.fill('zzz')
	await expect(page.getByText('No results.')).toBeVisible()
	await expect(page.getByRole('option')).toHaveCount(0)
	expect(errors).toEqual([])
})

test('single: the chevron toggles the list, a press picks, Escape closes and keeps the value', async ({
	page,
}) => {
	const errors = await open(page, 'single')
	const input = page.getByRole('combobox', { name: 'Framework' })
	await expect(input).toHaveValue('Nuxt')
	await page.getByRole('button', { name: 'Show options' }).click()
	await expanded(page, 'Framework')
	await expect(page.getByRole('option', { name: 'Nuxt' })).toHaveAttribute(
		'aria-selected',
		'true',
	)
	// A disabled row is never picked.
	const qwik = page.getByRole('option', { name: 'Qwik City' })
	await expect(qwik).toHaveAttribute('aria-disabled', 'true')
	await page.getByRole('option', { name: 'Remix' }).click()
	await collapsed(page, 'Framework')
	await expect(input).toHaveValue('Remix')
	await input.press('ArrowDown')
	await expanded(page, 'Framework')
	await input.press('Escape')
	await collapsed(page, 'Framework')
	await expect(input).toHaveValue('Remix')
	expect(errors).toEqual([])
})

test('clearable: the clear button empties the value and returns focus to the input', async ({
	page,
}) => {
	const errors = await open(page, 'with-icons')
	const input = page.getByRole('combobox', { name: 'View' })
	await expect(input).toHaveValue('Flags')
	await page.getByRole('button', { name: 'Clear' }).click()
	await expect(input).toHaveValue('')
	await expect(input).toBeFocused()
	expect(errors).toEqual([])
})

test('groups are named by their labels', async ({ page }) => {
	const errors = await open(page, 'groups')
	await page.getByRole('button', { name: 'Show options' }).click()
	await expect(
		page.getByRole('group', { name: 'Meta-frameworks' }).getByRole('option'),
	).toHaveText(['Next.js', 'SolidStart'])
	await expect(
		page.getByRole('group', { name: 'Static' }).getByRole('option'),
	).toHaveText(['Astro', '11ty'])
	expect(errors).toEqual([])
})

test('a long list scrolls inside the popup with the scroll fade on its viewport', async ({
	page,
}) => {
	const errors = await open(page, 'long-list')
	await page.getByRole('button', { name: 'Show options' }).click()
	const list = page.getByRole('listbox')
	await expect(list.getByRole('option')).toHaveCount(24)
	const viewport = page.locator('[data-slot="scroll-area-viewport"]').last()
	const overflow = await viewport.evaluate(
		(el) => el.scrollHeight > el.clientHeight,
	)
	expect(overflow).toBe(true)
	const mask = await viewport.evaluate(
		(el) =>
			getComputedStyle(el).maskImage || getComputedStyle(el).webkitMaskImage,
	)
	expect(mask).toContain('gradient')
	expect(errors).toEqual([])
})

test('multiple: chips per value, rows toggle with the list open, Backspace removes the last chip', async ({
	page,
}) => {
	const errors = await open(page, 'multiple')
	const picked = page.locator('[data-readout="picked"]')
	await expect(picked).toHaveText('next,astro')
	const input = page.getByRole('combobox', { name: 'Frameworks' })
	await expect(
		page.getByRole('button', { name: 'Remove Next.js' }),
	).toBeVisible()
	await expect(page.getByRole('button', { name: 'Remove Astro' })).toBeVisible()
	await page.getByRole('button', { name: 'Show options' }).click()
	await expanded(page, 'Frameworks')
	await page.getByRole('option', { name: 'Remix' }).click()
	await expanded(page, 'Frameworks')
	await expect(picked).toHaveText('next,astro,remix')
	await page.getByRole('option', { name: 'Next.js' }).click()
	await expect(picked).toHaveText('astro,remix')
	await input.press('Escape')
	await input.focus()
	await input.press('Backspace')
	await expect(picked).toHaveText('astro')
	await page.getByRole('button', { name: 'Remove Astro' }).click()
	await expect(picked).toHaveText('')
	expect(errors).toEqual([])
})

test('hideSelected: a pick leaves the list, removing its chip brings it back; all picked says so', async ({
	page,
}) => {
	const errors = await open(page, 'hide-selected')
	const input = page.getByRole('combobox', { name: 'Frameworks' })
	const readout = page.locator('[data-readout="picked"]')
	await expect(readout).toHaveText('next')
	await input.click()
	await expanded(page, 'Frameworks')
	const list = page.getByRole('listbox')
	// Next.js is a chip, not a row.
	await expect(list.getByRole('option')).toHaveText([
		'SvelteKit',
		'Nuxt',
		'Remix',
		'Astro',
		'SolidStart',
	])
	await list.getByRole('option', { name: 'Nuxt' }).click()
	await expect(readout).toHaveText('next,nuxt')
	await expect(list.getByRole('option', { name: 'Nuxt' })).toHaveCount(0)
	// The chip keeps its label though its row is gone.
	await expect(page.getByRole('button', { name: 'Remove Nuxt' })).toBeVisible()
	await page.getByRole('button', { name: 'Remove Nuxt' }).click()
	await expect(readout).toHaveText('next')
	await input.click()
	await expect(
		page.getByRole('listbox').getByRole('option', { name: 'Nuxt' }),
	).toBeVisible()
	expect(errors).toEqual([])

	const all = await open(page, 'all-selected')
	await page.getByRole('combobox', { name: 'Frameworks' }).click()
	await expect(page.getByText('Every framework is added.')).toBeVisible()
	await expect(page.getByRole('option')).toHaveCount(0)
	await page.getByRole('combobox', { name: 'Frameworks' }).fill('zz')
	await expect(page.getByText('No framework found.')).toBeVisible()
	expect(all).toEqual([])
})

test('hideSelected uncontrolled: chosen values leave the suggestions; a pick the app cancels stays a row', async ({
	page,
}) => {
	const errors = await open(page, 'hide-selected-guarded')
	const input = page.getByRole('combobox', { name: 'Frameworks' })
	await input.click()
	await expanded(page, 'Frameworks')
	const list = page.getByRole('listbox')
	// Next.js is a chip, so the recent suggestions hold only Nuxt.
	await expect(list.getByRole('option')).toHaveText(['Nuxt'])
	await input.fill('Re')
	await list.getByRole('option', { name: 'Remix' }).click()
	await expect(page.locator('[data-readout="note"]')).toHaveText(
		'Remix is locked.',
	)
	await expect(page.getByRole('button', { name: 'Remove Remix' })).toHaveCount(
		0,
	)
	await input.click()
	await input.fill('Re')
	await expect(
		page.getByRole('listbox').getByRole('option', { name: 'Remix' }),
	).toBeVisible()
	expect(errors).toEqual([])
})

test('variant: borderless has no border at rest, the hairline under the pointer and the focus color', async ({
	page,
}) => {
	const errors = await open(page, 'variants')
	const frame = (name: string) =>
		page
			.getByRole('combobox', { name, exact: true })
			.locator('xpath=ancestor::*[@data-slot="control-frame"][1]')
	const edge = (name: string) =>
		frame(name).evaluate((node) => getComputedStyle(node).borderTopColor)
	const bordered = await edge('Bordered')
	expect(bordered).not.toBe('rgba(0, 0, 0, 0)')
	expect(await edge('Borderless')).toBe('rgba(0, 0, 0, 0)')
	await frame('Borderless').hover()
	await expect.poll(() => edge('Borderless')).toBe(bordered)
	await page.mouse.move(0, 0)
	await page.getByRole('combobox', { name: 'Borderless', exact: true }).focus()
	await expect.poll(() => edge('Borderless')).not.toBe('rgba(0, 0, 0, 0)')
	expect(await edge('Borderless')).not.toBe(bordered)
	expect(errors).toEqual([])
})

test('chips wrap under the clear button and the chevron, which stay on the first line', async ({
	page,
}) => {
	const errors = await open(page, 'many-chips')
	const chevron = await page
		.getByRole('button', { name: 'Show options' })
		.boundingBox()
	const clear = await page.getByRole('button', { name: 'Clear' }).boundingBox()
	const first = await page
		.getByRole('button', { name: 'Remove Next.js' })
		.boundingBox()
	const last = await page
		.getByRole('button', { name: 'Remove Astro' })
		.boundingBox()
	// Several lines of chips, and the actions beside the first.
	expect(last!.y).toBeGreaterThan(first!.y + 20)
	const mid = (box: { y: number; height: number }) => box.y + box.height / 2
	expect(Math.abs(mid(chevron!) - mid(first!))).toBeLessThan(2)
	expect(Math.abs(mid(clear!) - mid(first!))).toBeLessThan(2)
	// No chip runs under the actions.
	for (const chip of await page.locator('[data-slot="combobox-chip"]').all()) {
		const box = (await chip.boundingBox())!
		expect(box.x + box.width).toBeLessThanOrEqual(clear!.x)
	}
	expect(errors).toEqual([])
})

test('create: the query is offered as a new row and chosen', async ({
	page,
}) => {
	const errors = await open(page, 'create-from-the-query')
	const input = page.getByRole('combobox', { name: 'Labels' })
	await input.click()
	await input.fill('Docs')
	const create = page.getByRole('option', { name: /Docs/ })
	await expect(create).toBeVisible()
	await create.click()
	await expect(page.locator('[data-readout="labels"]')).toHaveText('Bug,Docs')
	expect(errors).toEqual([])
})

test('empty: the empty line holds the popup while nothing matches', async ({
	page,
}) => {
	const errors = await open(page, 'empty')
	await expect(page.getByText('No frameworks found.')).toBeVisible()
	await expect(page.getByRole('option')).toHaveCount(0)
	expect(errors).toEqual([])
})

test('error: the input is invalid and described by the message', async ({
	page,
}) => {
	const errors = await open(page, 'error')
	const input = page.getByRole('combobox', { name: 'Framework' })
	await expect(input).toHaveAttribute('aria-invalid', 'true')
	await expect(input).toHaveAccessibleDescription('Choose a framework.')
	expect(errors).toEqual([])
})

test('disabled and read-only never open or change their value', async ({
	page,
}) => {
	const errors = await open(page, 'disabled-and-read-only')
	const disabled = page.getByRole('combobox', { name: 'Disabled' })
	await expect(disabled).toBeDisabled()
	const readOnly = page.getByRole('combobox', {
		name: 'Read-only',
		exact: true,
	})
	await readOnly.click()
	await readOnly.press('ArrowDown')
	await collapsed(page, 'Read-only')
	await expect(readOnly).toHaveValue('Astro')
	// Read-only chips keep their text and lose the remove button.
	await expect(page.getByRole('button', { name: /^Remove / })).toHaveCount(0)
	expect(errors).toEqual([])
})

test('controlled: value and open follow the app, with the reasons reported', async ({
	page,
}) => {
	const errors = await open(page, 'controlled')
	const state = page.locator('[data-readout="state"]')
	const input = page.getByRole('combobox', { name: 'Framework' })
	await expect(input).toHaveValue('Remix')
	await page.getByTestId('set-astro').click()
	await expect(input).toHaveValue('Astro')
	await page.getByTestId('toggle-open').click()
	await expanded(page, 'Framework')
	await page.getByRole('option', { name: 'Nuxt' }).click()
	await expect(state).toHaveText(/^nuxt closed /)
	await expect(input).toHaveValue('Nuxt')
	expect(errors).toEqual([])
})

test('controller: opens, sets and clears from outside', async ({ page }) => {
	const errors = await open(page, 'controller')
	const input = page.getByRole('combobox', { name: 'Framework' })
	await page.getByRole('button', { name: 'Choose Nuxt' }).click()
	await expect(input).toHaveValue('Nuxt')
	await expect(page.locator('[data-readout="value"]')).toHaveText('nuxt')
	await page.getByRole('button', { name: 'Clear' }).click()
	await expect(input).toHaveValue('')
	await page.getByRole('button', { name: 'Open', exact: true }).click()
	await expanded(page, 'Framework')
	expect(errors).toEqual([])
})

test('in a Field: its label names the input and its description describes it', async ({
	page,
}) => {
	const errors = await open(page, 'in-field')
	const input = page.getByRole('combobox', { name: 'Framework' })
	await expect(input).toHaveAccessibleDescription(
		'Used to scaffold the project.',
	)
	expect(errors).toEqual([])
})

test('form: name submits the values, not the text; reset restores the defaults', async ({
	page,
}) => {
	const errors = await open(page, 'form')
	await page.getByRole('button', { name: 'Submit' }).click()
	await expect(page.locator('[data-readout="sent"]')).toHaveText(
		'framework=next&many=remix&many=astro',
	)
	const input = page.getByRole('combobox', { name: 'Framework' })
	await page.getByRole('button', { name: 'Show options' }).first().click()
	await page.getByRole('option', { name: 'Nuxt' }).click()
	await expect(input).toHaveValue('Nuxt')
	await page.getByRole('button', { name: 'Reset' }).click()
	await expect(input).toHaveValue('Next.js')
	expect(errors).toEqual([])
})

test('native attributes and handlers reach the input and the popup', async ({
	page,
}) => {
	const errors = await open(page, 'native')
	const input = page.getByRole('combobox', { name: 'Native' })
	await expect(input).toHaveAttribute('id', 'native-input')
	await expect(input).toHaveAttribute('data-probe', 'input')
	await expect(input).toHaveClass(/app-input/)
	await input.press('ArrowDown')
	await expect(page.locator('[data-readout="keys"]')).toHaveText('ArrowDown;')
	const content = page.locator('[data-probe="content"]')
	await expect(content).toHaveClass(/app-content/)
	expect(errors).toEqual([])
})

test('composed from the layers: the same role, name, list and pick as the pre-bound combobox', async ({
	page,
}) => {
	const errors = await open(page, 'composed-from-the-layers')
	for (const name of ['Composed plan', 'Pre-bound plan']) {
		const input = page.getByRole('combobox', { name })
		await expect(input).toHaveValue('Pro')
		await input.focus()
		await input.press('ArrowDown')
		await expanded(page, name)
		const list = page.locator(`#${await input.getAttribute('aria-controls')}`)
		await expect(list.getByRole('option', { name: 'Pro' })).toHaveAttribute(
			'aria-selected',
			'true',
		)
		const count = await list.getByRole('option').count()
		expect(count).toBeGreaterThan(1)
		await list.getByRole('option').first().click()
		await collapsed(page, name)
		await expect(input).not.toHaveValue('Pro')
	}
	expect(errors).toEqual([])
})

test('leak: a combobox opened, picked and unmounted leaves no detached parts', async ({
	page,
}) => {
	await openStory(page, 'fluid-combobox--basic')
	await skipOnDevServer(page)
	const input = page.getByRole('combobox', { name: 'Framework' })
	for (const name of ['Nuxt', 'Remix']) {
		await input.click()
		await input.fill('')
		await page.getByRole('option', { name }).click()
	}
	await switchStory(page, 'fluid-button--variants')
	await page.waitForFunction(
		() => !document.querySelector('[data-slot^="combobox"]'),
	)
	await expect
		.poll(() => detachedElements(page, '[data-slot^="combobox"]'), {
			intervals: [100, 250, 500, 1000],
		})
		.toBe(0)
})
