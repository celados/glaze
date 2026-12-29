import { expect, test, type Locator, type Page } from '@playwright/test'

import { collectErrors, openStory } from './story'

// The Autocomplete on UI SDK (docs/ui-sdk-migration/components/
// autocomplete.md): the value is the text, the list only helps fill it in.
// Keyboard, focus and ARIA scenarios as data are in
// tests/conformance/autocomplete.contract.ts.

async function open(page: Page, id: string) {
	const errors = collectErrors(page)
	await openStory(page, `fluid-autocomplete--${id}`)
	return errors
}

test('any text is the value; suggestions filter and fill it in', async ({
	page,
}) => {
	const errors = await open(page, 'basic')
	const input = page.getByRole('combobox', { name: 'Fruit' })
	await input.fill('Dragonfruit')
	await expect(page.locator('[data-readout="text"]')).toHaveText('Dragonfruit')
	await expect(page.getByText('No fruits found.')).toBeVisible()
	await input.fill('ap')
	await expect(input).toHaveAttribute('aria-expanded', 'true')
	await expect(page.getByRole('option')).toHaveText(['Apple', 'Apricot'])
	await input.press('ArrowDown')
	await input.press('Enter')
	await expect(input).toHaveValue('Apple')
	await expect(page.locator('[data-readout="text"]')).toHaveText('Apple')
	await expect(input).toHaveAttribute('aria-expanded', 'false')
	expect(errors).toEqual([])
})

test('inline completion writes the rest of the first match after the caret', async ({
	page,
}) => {
	const errors = await open(page, 'inline-completion')
	const input = page.getByRole('combobox', { name: 'Fruit' })
	await input.focus()
	await page.keyboard.type('Ban')
	await expect(input).toHaveValue('Banana')
	const selection = await input.evaluate((el: HTMLInputElement) => [
		el.selectionStart,
		el.selectionEnd,
	])
	expect(selection).toEqual([3, 6])
	expect(errors).toEqual([])
})

test('search: groups, clear, and a submit on choose', async ({ page }) => {
	const errors = await open(page, 'search')
	const input = page.getByRole('combobox', { name: 'Search' })
	await input.fill('pe')
	await expect(
		page.getByRole('group', { name: 'Recent' }).getByRole('option'),
	).toHaveText(['Peach', 'Pear'])
	await page
		.getByRole('group', { name: 'All' })
		.getByRole('option', { name: 'Pear' })
		.click()
	await expect(page.locator('[data-readout="submitted"]')).toHaveText('Pear')
	await page.getByRole('button', { name: 'Clear' }).click()
	await expect(input).toHaveValue('')
	await expect(input).toBeFocused()
	expect(errors).toEqual([])
})

test('controlled: the trigger opens the suggestions for the text; an empty value shows the error', async ({
	page,
}) => {
	const errors = await open(page, 'controlled')
	const input = page.getByRole('combobox', { name: 'Controlled fruit' })
	await expect(input).toHaveValue('Cherry')
	await page.getByRole('button', { name: 'Show fruits' }).click()
	await expect(input).toHaveAttribute('aria-expanded', 'true')
	await expect(page.getByRole('option')).toHaveText(['Cherry'])
	await input.fill('')
	await expect(input).toHaveAttribute('aria-invalid', 'true')
	await expect(input).toHaveAccessibleDescription('Type a fruit.')
	expect(errors).toEqual([])
})

test('disabled: neither focusable nor changed', async ({ page }) => {
	const errors = await open(page, 'disabled')
	const input = page.getByRole('combobox', { name: 'Disabled fruit' })
	await expect(input).toBeDisabled()
	await expect(input).toHaveValue('Mango')
	expect(errors).toEqual([])
})

test('composed from the layers: the same role, filter and fill as the pre-bound autocomplete', async ({
	page,
}) => {
	const errors = await open(page, 'composed-from-the-layers')
	for (const name of ['Composed city', 'Pre-bound city']) {
		const input = page.getByRole('combobox', { name })
		await input.fill('on')
		await expect(input).toHaveAttribute('aria-expanded', 'true')
		const list = page.locator(`#${await input.getAttribute('aria-controls')}`)
		await expect(list.getByRole('option')).toHaveText([
			'Lisbon',
			'London',
			'Lyon',
		])
		await list.getByRole('option', { name: 'Lyon' }).click()
		await expect(input).toHaveValue('Lyon')
		await expect(input).toHaveAttribute('aria-expanded', 'false')
	}
	expect(errors).toEqual([])
})

/** The element's own computed opacity. */
const opacity = (target: Locator) =>
	target.evaluate((node) => getComputedStyle(node).opacity)

test('one fill glides under the highlighted row and the pointer; the match is semibold', async ({
	page,
}) => {
	const errors = await open(page, 'basic')
	const input = page.getByRole('combobox', { name: 'Fruit' })
	await input.fill('ap')
	const list = page.locator(`#${await input.getAttribute('aria-controls')}`)
	// The fill lives in the popup's scroll content, around the listbox.
	const highlight = page
		.locator('[data-slot="autocomplete-content"]')
		.locator('[data-slot="fluid-hover-highlight"]')
	const [apple, apricot] = [
		list.getByRole('option', { name: 'Apple' }),
		list.getByRole('option', { name: 'Apricot' }),
	]
	const over = async (row: Locator) => {
		if ((await highlight.count()) === 0) return false
		if ((await opacity(highlight.last())) === '0') return false
		const [a, b] = [
			(await highlight.last().boundingBox())!,
			(await row.boundingBox())!,
		]
		return Math.abs(a.y - b.y) < 1 && Math.abs(a.height - b.height) < 1
	}
	await input.press('ArrowDown')
	await expect(apple).toHaveAttribute('data-highlighted', '')
	await expect.poll(() => over(apple)).toBe(true)
	await apricot.hover()
	await expect.poll(() => over(apricot)).toBe(true)
	await expect(highlight).toHaveCount(1)
	const mark = apple.locator('mark')
	await expect(mark).toHaveText('Ap')
	expect(
		await mark.evaluate((node) => getComputedStyle(node).fontVariationSettings),
	).toMatch(/"wght" 550/)
	expect(errors).toEqual([])
})

test('a ↓ points into the open list until a row is highlighted, which shows ↵', async ({
	page,
}) => {
	const errors = await open(page, 'basic')
	const input = page.getByRole('combobox', { name: 'Fruit' })
	const down = page
		.locator('[data-slot="control-frame"]')
		.filter({ has: input })
		.locator('span[aria-hidden="true"] > svg')
		.last()
	await expect.poll(() => opacity(down)).toBe('0')
	await input.fill('ap')
	await expect(input).toHaveAttribute('aria-expanded', 'true')
	await expect.poll(() => opacity(down)).toBe('1')
	await input.press('ArrowDown')
	await expect.poll(() => opacity(down)).toBe('0')
	const list = page.locator(`#${await input.getAttribute('aria-controls')}`)
	const enter = (name: string) =>
		list.getByRole('option', { name }).locator('span[aria-hidden] > svg').last()
	await expect.poll(() => opacity(enter('Apple'))).toBe('1')
	await expect.poll(() => opacity(enter('Apricot'))).toBe('0')
	expect(errors).toEqual([])
})

test('loading: the field is busy; after a beat the glyph turns to a spinner, or one trails', async ({
	page,
}) => {
	const errors = await open(page, 'loading')
	const city = page.getByRole('combobox', { name: 'City' })
	const country = page.getByRole('combobox', { name: 'Country' })
	const frame = (input: Locator) =>
		page.locator('[data-slot="control-frame"]').filter({ has: input })
	await expect(city).toHaveAttribute('aria-busy', 'true')
	await expect(country).toHaveAttribute('aria-busy', 'true')
	const citySpinner = frame(city).locator('[data-spinner]')
	const spinning = () =>
		citySpinner.evaluate((el) =>
			el
				.getAnimations({ subtree: true })
				.some((animation) => animation instanceof CSSAnimation),
		)
	await expect.poll(() => opacity(citySpinner)).toBe('1')
	await expect.poll(spinning).toBe(true)
	await expect(frame(country).locator('[data-spinner]')).toHaveCount(1)
	const loading = page.getByRole('switch', { name: 'Loading' })
	await loading.click()
	await expect(city).not.toHaveAttribute('aria-busy')
	await expect.poll(() => opacity(citySpinner)).toBe('0')
	await expect.poll(spinning).toBe(false)
	await expect(frame(country).locator('[data-spinner]')).toHaveCount(0)
	// Within the beat nothing takes the trailing slot.
	const early = await page.evaluate(async () => {
		document.querySelector<HTMLElement>('[role="switch"]')!.click()
		await new Promise(requestAnimationFrame)
		const country = document.querySelector('[aria-label="Country"]')!
		return country.parentElement!.querySelectorAll('[data-spinner]').length
	})
	expect(early).toBe(0)
	await expect.poll(() => opacity(citySpinner)).toBe('1')
	await expect.poll(spinning).toBe(true)
	await expect(frame(country).locator('[data-spinner]')).toHaveCount(1)
	expect(errors).toEqual([])
})
