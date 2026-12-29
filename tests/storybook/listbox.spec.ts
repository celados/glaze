import { expect, test, type Locator, type Page } from '@playwright/test'

import { detachedElements, skipOnDevServer } from './leaks'
import { collectErrors, openStory, switchStory } from './story'

// The Listbox on UI SDK (docs/ui-sdk-migration/components/listbox.md): what a
// user and assistive technology observe, against UI SDK's contract. Keyboard,
// focus and ARIA scenarios as data are in tests/conformance/listbox.contract.ts.

async function open(page: Page, id: string) {
	const errors = collectErrors(page)
	await openStory(page, `fluid-listbox--${id}`)
	return errors
}

const background = (row: Locator) =>
	row.evaluate((el) => getComputedStyle(el).backgroundColor)
const radii = (row: Locator) =>
	row.evaluate((el) => {
		const style = getComputedStyle(el)
		return [style.borderStartStartRadius, style.borderEndStartRadius].join(' ')
	})

test('semantics: a named list of options, the chosen one selected and filled', async ({
	page,
}) => {
	const errors = await open(page, 'default')
	const list = page.getByRole('listbox', { name: 'Topic' })
	await expect(list.getByRole('option')).toHaveText([
		'Comments',
		'Mentions',
		'Reactions',
		'New sign-ins',
		'Billing',
	])
	const mentions = list.getByRole('option', { name: 'Mentions' })
	await expect(mentions).toHaveAttribute('aria-selected', 'true')
	expect(await background(mentions)).not.toBe(
		await background(list.getByRole('option', { name: 'Billing' })),
	)
	expect(errors).toEqual([])
})

test('pointer: a press on a row picks it; a disabled row is never picked', async ({
	page,
}) => {
	const errors = await open(page, 'default')
	const list = page.getByRole('listbox', { name: 'Topic' })
	await list.getByRole('option', { name: 'Billing' }).click()
	await expect(page.locator('[data-readout="value"]')).toHaveText('billing')
	const disabled = list.getByRole('option', { name: 'New sign-ins' })
	await expect(disabled).toHaveAttribute('aria-disabled', 'true')
	await disabled.click({ force: true })
	await expect(page.locator('[data-readout="value"]')).toHaveText('billing')
	expect(errors).toEqual([])
})

test('keyboard: one tab stop on the chosen row, arrows move the focus ring, Enter selects', async ({
	page,
}) => {
	const errors = await open(page, 'default')
	const list = page.getByRole('listbox', { name: 'Topic' })
	await page.keyboard.press('Tab')
	const mentions = list.getByRole('option', { name: 'Mentions' })
	await expect(mentions).toBeFocused()
	await page.keyboard.press('ArrowDown')
	const reactions = list.getByRole('option', { name: 'Reactions' })
	await expect(reactions).toBeFocused()
	expect(
		await reactions.evaluate((el) => getComputedStyle(el).boxShadow),
	).not.toBe('none')
	// The arrows skip the disabled row.
	await page.keyboard.press('ArrowDown')
	await expect(list.getByRole('option', { name: 'Billing' })).toBeFocused()
	await page.keyboard.press('Enter')
	await expect(page.locator('[data-readout="value"]')).toHaveText('billing')
	await page.keyboard.press('Home')
	await expect(list.getByRole('option', { name: 'Comments' })).toBeFocused()
	expect(errors).toEqual([])
})

test('selection follows focus with automatic activation', async ({ page }) => {
	const errors = await open(page, 'selection-follows-focus')
	await page.keyboard.press('Tab')
	await page.keyboard.press('ArrowUp')
	await expect(page.locator('[data-readout="value"]')).toHaveText('comments')
	expect(errors).toEqual([])
})

test('multiple: rows toggle, neighbouring chosen rows merge into one block', async ({
	page,
}) => {
	const errors = await open(page, 'multiple')
	const list = page.getByRole('listbox', { name: 'Email me about' })
	await expect(list).toHaveAttribute('aria-multiselectable', 'true')
	const comments = list.getByRole('option', { name: 'Comments' })
	const mentions = list.getByRole('option', { name: 'Mentions' })
	const reactions = list.getByRole('option', { name: 'Reactions' })
	// Two neighbours: the lower one's top corners are square.
	expect(await radii(mentions)).toMatch(/^0px /)
	await reactions.click()
	await expect(page.locator('[data-readout="value"]')).toHaveText(
		'comments,mentions,reactions',
	)
	expect(await radii(reactions)).toMatch(/^0px /)
	await mentions.click()
	await expect(page.locator('[data-readout="value"]')).toHaveText(
		'comments,reactions',
	)
	expect(await radii(reactions)).not.toMatch(/^0px /)
	expect(await radii(comments)).not.toMatch(/^0px /)
	expect(errors).toEqual([])
})

test('groups are named by their headings', async ({ page }) => {
	const errors = await open(page, 'groups')
	await expect(
		page.getByRole('group', { name: 'Fruits' }).getByRole('option'),
	).toHaveText(['Apple', 'Banana', 'Orange'])
	await expect(
		page.getByRole('group', { name: 'Vegetables' }).getByRole('option'),
	).toHaveText(['Carrot', 'Broccoli'])
	expect(errors).toEqual([])
})

test('a disabled list and a read-only list never change', async ({ page }) => {
	const errors = await open(page, 'disabled-and-read-only')
	const disabled = page.getByRole('listbox', { name: 'Disabled' })
	await expect(disabled).toHaveAttribute('aria-disabled', 'true')
	await disabled.getByRole('option', { name: 'Comments' }).click({
		force: true,
	})
	await expect(
		disabled.getByRole('option', { name: 'Billing' }),
	).toHaveAttribute('aria-selected', 'true')
	const readOnly = page.getByRole('listbox', { name: 'Read-only' })
	await expect(readOnly).toHaveAttribute('aria-readonly', 'true')
	await readOnly.getByRole('option', { name: 'Comments' }).click()
	await expect(
		readOnly.getByRole('option', { name: 'Reactions' }),
	).toHaveAttribute('aria-selected', 'true')
	expect(errors).toEqual([])
})

test('a long list scrolls past maxHeight, starting at the chosen option', async ({
	page,
}) => {
	const errors = await open(page, 'scrollable')
	const list = page.getByRole('listbox', { name: 'Time zone' })
	const box = await list.boundingBox()
	expect(box!.height).toBeLessThanOrEqual(201)
	await expect(list.getByRole('option', { name: 'UTC+09:00' })).toBeInViewport()
	// It scrolls in Glaze's ScrollArea, with no platform scrollbar; the arrow
	// keys keep the focused option in its view.
	const viewport = list.locator('[data-slot="scroll-area-viewport"]')
	expect(
		await viewport.evaluate((el) => getComputedStyle(el).scrollbarWidth),
	).toBe('none')
	await page.keyboard.press('Tab')
	await page.keyboard.press('End')
	await expect(list.getByRole('option', { name: 'UTC+14:00' })).toBeFocused()
	await expect(list.getByRole('option', { name: 'UTC+14:00' })).toBeInViewport()
	await list.hover()
	await expect(
		list.locator('[data-slot="scroll-area-scrollbar"]'),
	).toHaveAttribute('data-visible')
	expect(errors).toEqual([])
})

test('horizontal: Left and Right move', async ({ page }) => {
	const errors = await open(page, 'horizontal')
	const list = page.getByRole('listbox', { name: 'Size' })
	await expect(list).toHaveAttribute('aria-orientation', 'horizontal')
	await page.keyboard.press('Tab')
	await expect(
		list.getByRole('option', { name: 'M', exact: true }),
	).toBeFocused()
	await page.keyboard.press('ArrowRight')
	await expect(
		list.getByRole('option', { name: 'L', exact: true }),
	).toBeFocused()
	expect(errors).toEqual([])
})

test('a Field label names the list', async ({ page }) => {
	const errors = await open(page, 'labelled')
	await expect(page.getByRole('listbox', { name: 'Topic' })).toBeVisible()
	expect(errors).toEqual([])
})

test('controller: selects all and clears from outside', async ({ page }) => {
	const errors = await open(page, 'controller')
	await page.getByRole('button', { name: 'Select all' }).click()
	await expect(page.locator('[data-readout="value"]')).toHaveText(
		'comments,mentions,reactions,billing',
	)
	await page.getByRole('button', { name: 'Clear' }).click()
	await expect(page.locator('[data-readout="value"]')).toHaveText('')
	expect(errors).toEqual([])
})

test('native attributes and handlers reach the list', async ({ page }) => {
	const errors = await open(page, 'native')
	const list = page.getByRole('listbox', { name: 'Native' })
	await expect(list).toHaveAttribute('id', 'native-list')
	await expect(list).toHaveAttribute('data-probe', 'list')
	await page.keyboard.press('Tab')
	await page.keyboard.press('ArrowDown')
	await expect(page.locator('[data-readout="keys"]')).toHaveText('ArrowDown;')
	expect(errors).toEqual([])
})

test('composed from the layers: the same role, name, rows and pick as the pre-bound listbox', async ({
	page,
}) => {
	const errors = await open(page, 'composed-from-the-layers')
	for (const name of ['Composed plan', 'Pre-bound plan']) {
		const list = page.getByRole('listbox', { name })
		const rows = list.getByRole('option')
		expect(await rows.count()).toBeGreaterThan(1)
		const pro = list.getByRole('option', { name: 'Pro' })
		await expect(pro).toHaveAttribute('aria-selected', 'true')
		await rows.first().click()
		await expect(rows.first()).toHaveAttribute('aria-selected', 'true')
		await expect(pro).toHaveAttribute('aria-selected', 'false')
		await expect(rows.first()).toBeFocused()
	}
	expect(errors).toEqual([])
})

test('leak: an unmounted listbox leaves no detached parts', async ({
	page,
}) => {
	await openStory(page, 'fluid-listbox--multiple')
	await skipOnDevServer(page)
	await page.getByRole('option', { name: 'Billing' }).click()
	await switchStory(page, 'fluid-button--variants')
	await page.waitForFunction(
		() => !document.querySelector('[data-slot^="listbox"]'),
	)
	await expect
		.poll(() => detachedElements(page, '[data-slot^="listbox"]'), {
			intervals: [100, 250, 500, 1000],
		})
		.toBe(0)
})

test('virtualFocus in a scrolling list: the list is the one tab stop, the viewport is none', async ({
	page,
}) => {
	const errors = await open(page, 'scrollable-virtual-focus')
	const list = page.getByRole('listbox', { name: 'Time zone' })
	await page.keyboard.press('Tab')
	await expect(list).toBeFocused()
	await page.keyboard.press('Tab')
	expect(await list.evaluate((el) => el.contains(document.activeElement))).toBe(
		false,
	)
	expect(errors).toEqual([])
})
