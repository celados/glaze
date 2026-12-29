import { expect, test, type Locator, type Page } from '@playwright/test'

import { motionTokens } from '../../src/motion/fluid/motion-tokens'
import { detachedElements, skipOnDevServer } from './leaks'
import {
	startFrames,
	stopFrames,
	waitSettled,
	type Frame,
} from './popup-frames'
import {
	collectErrors,
	openStory,
	settle as settleTarget,
	switchStory,
} from './story'

// The Select on UI SDK (docs/ui-sdk-migration/components/select.md): what a user
// and assistive technology observe, against UI SDK's contract. Keyboard,
// focus and ARIA scenarios as data are in tests/conformance/select.contract.ts.

const content = '[data-slot="select-content"]'
const settle = (page: Page) => waitSettled(page, content)

/**
 * The list has closed: UI SDK's Select keeps its list in the page, `hidden`,
 * once it has opened (and from the start with composed rows), so "closed" is
 * absent or hidden, not unmounted (components/select.md, "Gaps").
 */
const waitClosed = (page: Page) =>
	page.waitForFunction(
		(selector) =>
			[...document.querySelectorAll<HTMLElement>(selector)].every(
				(el) => el.hidden,
			),
		content,
	)

/** Opens a story through a helper that fails on page errors. */
async function open(
	page: Page,
	id: string,
	globals: Record<string, string> = {},
	args: Record<string, string | boolean> = {},
) {
	const errors = collectErrors(page)
	await openStory(
		page,
		id,
		globals,
		Object.fromEntries(Object.entries(args).map(([k, v]) => [k, String(v)])),
	)
	return errors
}

const style = (locator: Locator, property: string) =>
	locator.evaluate(
		(el, name) => getComputedStyle(el).getPropertyValue(name),
		property,
	)

test('fixture: a named combobox showing the chosen label; the keyboard opens on it, skips the disabled row, picks and returns focus', async ({
	page,
}) => {
	const errors = await open(page, 'fluid-select--fixture')
	const trigger = page.getByRole('combobox')
	await expect(trigger).toHaveAttribute('aria-haspopup', 'listbox')
	await expect(trigger).toHaveAttribute('aria-expanded', 'false')
	// `items` on the root: the label is known before the list has ever opened.
	await expect(trigger).toContainText('Duplicate')
	await expect(page.locator(content)).toHaveCount(0)
	await trigger.focus()
	await page.keyboard.press('Enter')
	const list = page.getByRole('listbox')
	await expect(list).toBeVisible()
	await expect(trigger).toHaveAttribute('aria-expanded', 'true')
	await expect(trigger).toHaveAttribute(
		'aria-controls',
		(await list.getAttribute('id'))!,
	)
	const options = page.getByRole('option')
	await expect(options).toHaveCount(5)
	// UI SDK moves real focus to the chosen row.
	const duplicate = page.getByRole('option', { name: 'Duplicate' })
	await expect(duplicate).toHaveAttribute('aria-selected', 'true')
	await expect(duplicate).toBeFocused()
	await expect(duplicate).toHaveAttribute('data-highlighted', '')
	await page.keyboard.press('ArrowDown')
	await expect(page.getByRole('option', { name: 'Copy link' })).toBeFocused()
	await page.keyboard.press('ArrowDown')
	// Archive is disabled: the keyboard skips it.
	await expect(page.getByRole('option', { name: 'Archive' })).toHaveAttribute(
		'aria-disabled',
		'true',
	)
	await expect(page.getByRole('option', { name: 'Settings' })).toBeFocused()
	await page.keyboard.press('Enter')
	await expect(trigger).toContainText('Settings')
	await expect(list).toBeHidden()
	await expect(trigger).toBeFocused()
	await expect(trigger).toHaveAttribute('aria-expanded', 'false')
	// Typeahead in the open list, then Escape closes without choosing.
	await trigger.click()
	await expect(page.getByRole('option', { name: 'Settings' })).toBeFocused()
	await page.keyboard.press('c')
	await expect(page.getByRole('option', { name: 'Copy link' })).toBeFocused()
	await page.keyboard.press('Escape')
	await expect(list).toBeHidden()
	await expect(trigger).toContainText('Settings')
	expect(errors).toEqual([])
})

test('groups: rows sit in groups named by their labels; the separator is not an option', async ({
	page,
}) => {
	await open(page, 'fluid-select--groups')
	await page.getByRole('combobox').click()
	const account = page.getByRole('group', { name: 'Account' })
	await expect(account.getByRole('option')).toHaveText(['Profile', 'Email'])
	await expect(
		page.getByRole('group', { name: 'Preferences' }).getByRole('option'),
	).toHaveText(['Notifications', 'Privacy'])
	await expect(page.locator('[data-slot="select-separator"]')).toHaveCount(1)
	await expect(page.locator('[data-slot="select-separator"]')).toHaveAttribute(
		'aria-hidden',
		'true',
	)
})

test('an empty select opened with the pointer lights the first row without a ring; the trigger holds the active fill while open', async ({
	page,
}) => {
	const errors = await open(page, 'fluid-select--basic')
	const trigger = page.getByRole('combobox')
	await expect(trigger).toContainText('Select a fruit…')
	await expect(trigger.locator('[data-slot="select-value"]')).toHaveAttribute(
		'data-placeholder',
		'',
	)
	const rest = await style(trigger, 'background-color')
	await trigger.hover()
	await settleTarget(trigger)
	const hovered = await style(trigger, 'background-color')
	expect(hovered).not.toBe(rest)
	await trigger.click()
	const apple = page.getByRole('option', { name: 'Apple' })
	await expect(apple).toHaveAttribute('data-highlighted', '')
	await expect(page.locator('[data-highlighted]')).toHaveCount(1)
	await expect(page.locator(content)).toHaveAttribute(
		'data-modality',
		'pointer',
	)
	// The pointer lit it: the list's one soft highlight surface under it (the
	// row draws no fill of its own), no keyboard ring.
	await settle(page)
	expect(await style(apple, 'box-shadow')).toBe('none')
	expect(await style(apple, 'background-color')).toBe('rgba(0, 0, 0, 0)')
	const surface = page
		.locator(`${content} [data-slot="fluid-hover-highlight"]`)
		.last()
	await expect
		.poll(async () => {
			if ((await surface.count()) === 0) return false
			const [a, b] = [
				(await surface.boundingBox())!,
				(await apple.boundingBox())!,
			]
			return Math.abs(a.y - b.y) < 1 && Math.abs(a.height - b.height) < 1
		})
		.toBe(true)
	await expect
		.poll(() => style(surface, 'background-color'))
		.not.toBe('rgba(0, 0, 0, 0)')
	// The popup is open: the trigger holds a fill (FF's data-[state=open]:bg-active)
	// that neither the rest colour nor the hover one, with the pointer still on it.
	await expect(trigger).toHaveAttribute('data-open')
	await settleTarget(trigger)
	const openBg = await style(trigger, 'background-color')
	expect(openBg).not.toBe(rest)
	expect(openBg).not.toBe(hovered)
	expect(openBg).not.toBe('rgba(0, 0, 0, 0)')
	expect(errors).toEqual([])
})

// Real mouse moves (`locator.click()` teleports): the row under the pointer
// lights alone and a press picks that row, not the one lit before; a disabled
// row does not light and a press on it picks nothing. (Was the fluid list
// registry's first-row check in verification/fluid/semantics.ts.)
test('real mouse moves: the row under the pointer lights alone and a press picks it; a disabled row neither lights nor picks', async ({
	page,
}) => {
	const errors = await open(page, 'fluid-select--fixture')
	const trigger = page.getByRole('combobox')
	await expect(trigger).toContainText('Duplicate')
	const moveTo = async (target: Locator) => {
		const box = (await target.boundingBox())!
		await page.mouse.move(box.x + 24, box.y + box.height / 2, { steps: 12 })
	}
	await moveTo(trigger)
	await page.mouse.down()
	await page.mouse.up()
	await expect(trigger).toHaveAttribute('aria-expanded', 'true')
	await settle(page)
	const options = page.getByRole('option')
	const disabled = page.getByRole('option', { disabled: true })
	await moveTo(disabled)
	await expect(disabled).not.toHaveAttribute('data-highlighted', '')
	await page.mouse.down()
	await page.mouse.up()
	await expect(page.locator(content)).toBeVisible()
	await expect(trigger).toContainText('Duplicate')
	await moveTo(options.first())
	await expect(options.first()).toHaveAttribute('data-highlighted', '')
	await expect(page.locator(`${content} [data-highlighted]`)).toHaveCount(1)
	const first = (await options.first().textContent())!.trim()
	await page.mouse.down()
	await page.mouse.up()
	await expect(trigger).toContainText(first)
	await waitClosed(page)
	expect(errors).toEqual([])
})

test('a pointer pick hands focus back without a ring; a keyboard pick keeps it', async ({
	page,
}) => {
	await open(page, 'fluid-select--basic')
	const trigger = page.getByRole('combobox')
	await trigger.click()
	await page.getByRole('option', { name: 'Banana' }).click()
	await expect(trigger).toBeFocused()
	await expect(trigger).toContainText('Banana')
	expect(await trigger.evaluate((el) => el.matches(':focus-visible'))).toBe(
		false,
	)
	expect(await style(trigger, 'box-shadow')).toBe('none')
	await page.keyboard.press('Enter')
	await expect(page.getByRole('listbox')).toBeVisible()
	await page.keyboard.press('ArrowDown')
	await page.keyboard.press('Enter')
	await expect(trigger).toBeFocused()
	await expect(trigger).toContainText('Cherry')
	expect(await trigger.evaluate((el) => el.matches(':focus-visible'))).toBe(
		true,
	)
	expect(await style(trigger, 'box-shadow')).not.toBe('none')
})

test('the keyboard draws the ring on the highlighted row; the chosen row is the stronger background with its tick drawn', async ({
	page,
}) => {
	await open(page, 'fluid-select--fixture')
	const trigger = page.getByRole('combobox')
	await trigger.focus()
	await page.keyboard.press('ArrowDown')
	await expect(page.locator(content)).toHaveAttribute(
		'data-modality',
		'keyboard',
	)
	await settle(page)
	const chosen = page.getByRole('option', { name: 'Duplicate' })
	await expect.poll(() => style(chosen, 'box-shadow')).toContain('inset')
	await settleTarget(chosen)
	const chosenBg = await style(chosen, 'background-color')
	await page.keyboard.press('ArrowDown')
	const next = page.getByRole('option', { name: 'Copy link' })
	await expect.poll(() => style(next, 'box-shadow')).toContain('inset')
	await expect.poll(() => style(chosen, 'box-shadow')).toBe('none')
	// The chosen row keeps its background; the highlighted one is softer.
	await expect.poll(() => style(chosen, 'background-color')).toBe(chosenBg)
	await expect.poll(() => style(next, 'background-color')).not.toBe(chosenBg)
	// Lit rows read in the foreground colour; the rest muted.
	const edit = page.getByRole('option', { name: 'Edit' })
	expect(await style(edit, 'color')).not.toBe(await style(chosen, 'color'))
	// The tick: drawn on the chosen row, undrawn elsewhere, always in the slot.
	const tick = (row: Locator) =>
		row.locator('[data-slot="select-item-indicator"] path')
	await expect.poll(() => style(tick(chosen), 'stroke-dashoffset')).toBe('0px')
	expect(await style(tick(edit), 'stroke-dashoffset')).toBe('1px')
	await expect(
		edit.locator('[data-slot="select-item-indicator"]'),
	).toBeAttached()
})

test('the list is the Fluid surface in the top layer, one gutter below the trigger and at least as wide', async ({
	page,
}) => {
	await open(page, 'fluid-select--fixture')
	const trigger = page.getByRole('combobox')
	await trigger.click()
	const list = page.locator(content)
	await settle(page)
	const look = await list.evaluate((el) => {
		const s = getComputedStyle(el)
		return {
			top: el.matches(':popover-open'),
			shadow: s.boxShadow !== 'none',
			radius: s.borderTopLeftRadius,
		}
	})
	expect(look.top).toBe(true)
	expect(look.shadow).toBe(true)
	expect(look.radius).not.toBe('0px')
	const t = (await trigger.boundingBox())!
	const l = (await list.boundingBox())!
	expect(Math.abs(l.y - (t.y + t.height) - 6)).toBeLessThan(1)
	expect(Math.abs(l.x - t.x)).toBeLessThan(1)
	expect(l.width).toBeGreaterThanOrEqual(t.width - 0.5)
	await expect(list).toHaveAttribute('data-side', 'bottom')
	await expect(list).toHaveAttribute('data-align', 'start')
	await expect(list).toHaveAttribute('data-has-icons', '')
})

test('a long list is at most 300px tall and scrolls; the keyboard keeps its row in view', async ({
	page,
}) => {
	await open(page, 'fluid-select--scrollable-list')
	const trigger = page.getByRole('combobox')
	await trigger.click()
	const list = page.locator(content)
	await settle(page)
	const box = (await list.boundingBox())!
	expect(box.height).toBeLessThanOrEqual(300.5)
	const viewport = list.locator('[data-slot="scroll-area-viewport"]')
	expect(
		await viewport.evaluate((el) => el.scrollHeight > el.clientHeight),
	).toBe(true)
	await page.keyboard.press('End')
	const last = page.getByRole('option', { name: '(UTC+12) Auckland' })
	await expect(last).toBeFocused()
	await expect(last).toBeInViewport()
	expect(await viewport.evaluate((el) => el.scrollTop)).toBeGreaterThan(0)
	await page.keyboard.press('Enter')
	await expect(trigger).toContainText('Auckland')
})

test('icons: the trigger shows the chosen row icon, before the list opens and after a pick', async ({
	page,
}) => {
	await open(page, 'fluid-select--with-icons')
	const trigger = page.getByRole('combobox')
	const icon = trigger.locator('[data-slot="select-value-icon"] svg')
	await expect(icon).toHaveCount(1)
	const before = await icon.innerHTML()
	await trigger.click()
	await page.getByRole('option', { name: 'Dark' }).click()
	await expect(trigger).toContainText('Dark')
	await expect.poll(() => icon.innerHTML()).not.toBe(before)
	await expect(
		trigger.locator('[data-slot="select-value-icon"]'),
	).toHaveAttribute('aria-hidden', 'true')
})

test('error: the message describes the invalid trigger and the border turns to danger', async ({
	page,
}) => {
	await open(page, 'fluid-select--error-state')
	const trigger = page.getByRole('combobox')
	await expect(trigger).toHaveAttribute('aria-invalid', 'true')
	await expect(trigger).toHaveAccessibleDescription(
		'Please select a role to continue.',
	)
	await open(page, 'fluid-select--basic')
	const plain = await style(page.getByRole('combobox'), 'border-top-color')
	await open(page, 'fluid-select--error-state')
	expect(await style(page.getByRole('combobox'), 'border-top-color')).not.toBe(
		plain,
	)
})

test('disabled: neither the select nor a disabled row can be chosen', async ({
	page,
}) => {
	await open(page, 'fluid-select--disabled')
	const [locked, partial] = [
		page.getByRole('combobox').nth(0),
		page.getByRole('combobox').nth(1),
	]
	await expect(locked).toBeDisabled()
	await expect
		.poll(async () => Number(await style(locked, 'opacity')))
		.toBe(0.5)
	await partial.click()
	const disabled = page.getByRole('option', { disabled: true })
	await expect(disabled).toHaveCount(1)
	await disabled.dispatchEvent('click')
	await expect(page.getByRole('listbox')).toBeVisible()
	await expect(partial).toContainText(/…$/)
})

test('multiple: an array value; rows toggle and the list stays open', async ({
	page,
}) => {
	const errors = await open(page, 'fluid-select--multiple')
	const trigger = page.getByRole('combobox', { name: 'Fruits' })
	await expect(trigger).toContainText('Apple')
	await trigger.click()
	await expect(page.getByRole('listbox')).toHaveAttribute(
		'aria-multiselectable',
		'true',
	)
	await page.getByRole('option', { name: 'Banana' }).click()
	await expect(page.locator('[data-readout="picked"]')).toHaveText(
		'apple,banana',
	)
	await expect(page.getByRole('listbox')).toBeVisible()
	await page.getByRole('option', { name: 'Apple' }).click()
	await expect(page.locator('[data-readout="picked"]')).toHaveText('banana')
	await expect(page.getByRole('option', { name: 'Apple' })).toHaveAttribute(
		'aria-selected',
		'false',
	)
	await page.keyboard.press('Escape')
	await expect(page.getByRole('listbox')).toBeHidden()
	await expect(trigger).toContainText('Banana')
	expect(errors).toEqual([])
})

test('controlled: onValueChange(value, details) and onOpenChange(open, details) report reasons; both set from outside', async ({
	page,
}) => {
	const errors = await open(page, 'fluid-select--controlled')
	const trigger = page.getByRole('combobox', { name: 'Fruit' })
	const state = page.locator('[data-readout="state"]')
	await expect(state).toHaveText('banana closed none')
	await trigger.click()
	await expect(state).toHaveText('banana open open:trigger-press')
	await page.getByRole('option', { name: 'Mango' }).click()
	await expect(trigger).toContainText('Mango')
	await expect(state).toHaveText(/^mango closed open:item-press$/)
	await page.getByTestId('set-cherry').click()
	await expect(trigger).toContainText('Cherry')
	await page.getByTestId('toggle-open').click()
	await expect(page.getByRole('listbox')).toBeVisible()
	await page.keyboard.press('Escape')
	await expect(page.getByRole('listbox')).toBeHidden()
	await expect(state).toHaveText('cherry closed open:escape-key')
	expect(errors).toEqual([])
})

test('controller: opens, sets and clears the select from outside', async ({
	page,
}) => {
	await open(page, 'fluid-select--controller')
	const trigger = page.getByRole('combobox', { name: 'Fruit' })
	await page.getByRole('button', { name: 'Open' }).click()
	await expect(page.getByRole('listbox')).toBeVisible()
	await page.keyboard.press('Escape')
	await page.getByRole('button', { name: 'Choose Mango' }).click()
	await expect(trigger).toContainText('Mango')
	await expect(page.locator('[data-readout="value"]')).toHaveText('mango')
	await page.getByRole('button', { name: 'Clear' }).click()
	await expect(trigger).toContainText('Pick a fruit')
	await expect(page.locator('[data-readout="value"]')).toHaveText('null')
})

test('object values: Select<Member> shows the label, submits and reports the object', async ({
	page,
}) => {
	await open(page, 'fluid-select--object-values')
	const trigger = page.getByRole('combobox', { name: 'Assignee' })
	await expect(trigger).toContainText('Inès Moreau')
	await trigger.click()
	await expect(
		page.getByRole('option', { name: 'Inès Moreau' }),
	).toHaveAttribute('aria-selected', 'true')
	await page.getByRole('option', { name: 'Kofi Mensah' }).click()
	await expect(page.locator('[data-readout="value"]')).toHaveText('3')
})

test('alignItemWithTrigger: the chosen row lies over the trigger', async ({
	page,
}) => {
	await open(
		page,
		'fluid-select--placement',
		{},
		{ alignItemWithTrigger: true },
	)
	const trigger = page.getByRole('combobox', { name: 'Priority' })
	await trigger.click()
	await settle(page)
	const t = (await trigger.boundingBox())!
	const row = (await page
		.getByRole('option', { name: 'Medium' })
		.boundingBox())!
	expect(Math.abs(row.y - t.y)).toBeLessThan(2)
	expect(Math.abs(row.y + row.height / 2 - (t.y + t.height / 2))).toBeLessThan(
		2,
	)
})

test('placement: side="top" opens above the trigger and unfolds from there', async ({
	page,
}) => {
	await open(page, 'fluid-select--placement', {}, { side: 'top' })
	const trigger = page.getByRole('combobox', { name: 'Priority' })
	await trigger.click()
	await settle(page)
	const list = page.locator(content)
	await expect(list).toHaveAttribute('data-side', 'top')
	const t = (await trigger.boundingBox())!
	const l = (await list.boundingBox())!
	expect(Math.abs(t.y - (l.y + l.height) - 6)).toBeLessThan(1)
})

test('presentation sheet: a full-width sheet on the bottom edge; choosing closes it', async ({
	page,
}) => {
	const errors = await open(
		page,
		'fluid-select--presentation',
		{},
		{ presentation: 'sheet' },
	)
	const trigger = page.getByRole('combobox', { name: 'Fruit' })
	await trigger.click()
	const list = page.locator(content)
	await expect(list).toHaveAttribute('data-presentation', 'sheet')
	// Shown once UI SDK has presented the sheet (its code loads on demand;
	// until then UI SDK keeps the list hidden).
	await expect(list).toBeVisible()
	await settle(page)
	// UI SDK's sheet viewport (the content's parent) spans the page.
	const size = await list.evaluate((el) => ({
		width: el.parentElement!.clientWidth,
		height: window.innerHeight,
	}))
	await expect
		.poll(async () => {
			const box = (await list.boundingBox())!
			return Math.round(box.y + box.height)
		})
		.toBe(size.height)
	const box = (await list.boundingBox())!
	expect(Math.round(box.x)).toBe(0)
	expect(Math.round(box.width)).toBe(size.width)
	expect(await style(list, 'border-bottom-left-radius')).toBe('0px')
	// Rows get a finger's height.
	expect(
		(await page.getByRole('option', { name: 'Cherry' }).boundingBox())!.height,
	).toBe(44)
	await page.getByRole('option', { name: 'Cherry' }).click()
	await waitClosed(page)
	await expect(trigger).toContainText('Cherry')
	expect(errors).toEqual([])
})

// UI SDK loads its sheet code on demand and, until it arrives, keeps the list
// hidden (since 0.1.0-beta.7; docs/ui-sdk-migration/upstream/
// sheet-shown-before-presented.issue.md, vercel-labs/ui#530). The module is
// held back so the pending state lasts long enough to read.
test('presentation sheet: while its code loads, the list is neither shown nor in the flow', async ({
	page,
}) => {
	let release!: () => void
	const held = new Promise<void>((resolve) => (release = resolve))
	await page.route(/sheet-presentation/, async (route) => {
		await held
		await route.continue()
	})
	const errors = await open(
		page,
		'fluid-select--presentation',
		{},
		{ presentation: 'sheet' },
	)
	const trigger = page.getByRole('combobox', { name: 'Fruit' })
	const below = page.getByRole('heading').or(trigger).first()
	const before = (await below.boundingBox())!.y
	const pageHeight = () =>
		page.evaluate(() => document.documentElement.scrollHeight)
	const height = await pageHeight()
	await trigger.click()
	const list = page.locator(content)
	await expect(list).toHaveAttribute('data-presentation', 'sheet')
	await expect(list).toHaveAttribute('data-open')
	// Pending: open, but not shown and taking no room.
	await expect(list).toBeHidden()
	expect(await list.evaluate((el) => el.parentElement!.offsetHeight)).toBe(0)
	expect(await pageHeight()).toBe(height)
	expect((await below.boundingBox())!.y).toBe(before)
	release()
	await expect(list).toBeVisible()
	await expect
		.poll(() =>
			list.evaluate((el) => el.parentElement!.matches(':popover-open')),
		)
		.toBe(true)
	expect(errors).toEqual([])
})

for (const presentation of ['popover', 'auto'] as const)
	test(`presentation ${presentation} with a mouse: the floating list`, async ({
		page,
	}) => {
		await open(page, 'fluid-select--presentation', {}, { presentation })
		await page.getByRole('combobox', { name: 'Fruit' }).click()
		await expect(page.locator(content)).toHaveAttribute(
			'data-presentation',
			'popover',
		)
	})

test('in a Popover: picks; Escape closes the list, then the popover', async ({
	page,
}) => {
	const errors = await open(page, 'fluid-select--in-popover')
	await page.getByRole('button', { name: 'Filters' }).click()
	const dialog = page.getByRole('dialog', { name: 'Filters' })
	const trigger = dialog.getByRole('combobox', { name: 'Fruit' })
	await trigger.click()
	await page.getByRole('option', { name: 'Mango' }).click()
	await expect(page.locator('[data-readout="value"]')).toHaveText('mango')
	await expect(dialog).toBeVisible()
	await trigger.click()
	await page.keyboard.press('Escape')
	await expect(page.getByRole('listbox')).toBeHidden()
	await expect(dialog).toBeVisible()
	await page.keyboard.press('Escape')
	await expect(dialog).toBeHidden()
	expect(errors).toEqual([])
})

test('right to left: the list aligns to the trigger start, its right edge', async ({
	page,
}) => {
	await open(page, 'fluid-select--rtl')
	const trigger = page.getByRole('combobox')
	await trigger.click()
	await settle(page)
	const t = (await trigger.boundingBox())!
	const l = (await page.locator(content).boundingBox())!
	expect(Math.abs(l.x + l.width - (t.x + t.width))).toBeLessThan(1)
	expect(
		await style(trigger.locator('[data-slot="select-value"]'), 'text-align'),
	).toBe('start')
})

test('forms: name, required, reset, disabled, read-only, multiple, a disabling fieldset and form=', async ({
	page,
}) => {
	const errors = await open(page, 'fluid-select--form')
	const submit = page.getByRole('button', { name: 'Submit' })
	const submitted = page.locator('[data-readout="submitted"]')
	// Required and empty: the browser blocks the submission.
	await submit.click()
	await expect(submitted).toHaveText('')
	// An outside <label for> names the trigger.
	const fruit = page.getByRole('combobox', { name: 'Fruit' })
	await fruit.click()
	await page.getByRole('option', { name: 'Cherry' }).click()
	await submit.click()
	// Disabled leaves the form; read-only stays; multiple submits each value;
	// `form` joins a select outside the form.
	await expect(submitted).toHaveText(
		'fruit=cherry&size=m&kept=cherry&toppings=apple&toppings=mango&inset=banana&outside=mango',
	)
	// Read-only: focusable, not changeable.
	const kept = page.getByRole('combobox', { name: 'Kept' })
	await expect(kept).toHaveAttribute('aria-readonly', 'true')
	// Read-only: it opens to show the choices, but no choice changes it.
	await kept.focus()
	await page.keyboard.press('a')
	await expect(kept).toContainText('Cherry')
	await kept.click()
	await expect(kept).toHaveAttribute('aria-expanded', 'true')
	await page.keyboard.press('ArrowDown')
	await page.keyboard.press('Enter')
	await expect(kept).toContainText('Cherry')
	await page.keyboard.press('Escape')
	await waitClosed(page)
	// A disabling fieldset: disabled and out of the form.
	await page.getByTestId('toggle-fieldset').click()
	const inset = page.getByRole('combobox', { name: 'In fieldset' })
	await expect(inset).toBeDisabled()
	await expect(inset).toHaveAttribute('data-disabled', '')
	await expect.poll(async () => Number(await style(inset, 'opacity'))).toBe(0.5)
	await submit.click()
	await expect(submitted).not.toContainText('inset=')
	await page.getByTestId('toggle-fieldset').click()
	// Reset returns each select to its defaultValue.
	const size = page.getByRole('combobox', { name: 'Size' })
	await size.click()
	await page.getByRole('option', { name: 'l' }).click()
	await expect(size).toHaveText('l')
	await page.getByRole('button', { name: 'Reset' }).click()
	await expect(size).toHaveText('m')
	await expect(fruit).toContainText('Pick a fruit')
	expect(errors).toEqual([])
})

test('in a Field: the label names the trigger, the description describes it, and the field state reaches it', async ({
	page,
}) => {
	const errors = await open(
		page,
		'fluid-select--in-field',
		{},
		{ readOnly: true, invalid: true },
	)
	const trigger = page.getByRole('combobox', { name: 'Visibility' })
	await expect(trigger).toHaveAccessibleDescription('Who can see the project.')
	await expect(trigger).toHaveAttribute('aria-readonly', 'true')
	await expect(trigger).toHaveAttribute('aria-required', 'true')
	await expect(trigger).toHaveAttribute('aria-invalid', 'true')
	await open(page, 'fluid-select--in-field', {}, { disabled: true })
	await expect(
		page.getByRole('combobox', { name: 'Visibility' }),
	).toBeDisabled()
	expect(errors).toEqual([])
})

test('composed from the layers: a Select in a Field has the same role, name, description, value, keyboard, list name and success tick as the pre-bound one', async ({
	page,
}) => {
	const errors = await open(page, 'fluid-select--composed-from-the-layers')
	const list = page.locator(`${content}:not([hidden])`)
	for (const name of ['Composed plan', 'Pre-bound plan']) {
		const trigger = page.getByRole('combobox', { name })
		await expect(trigger).toHaveAccessibleDescription('Billed monthly.')
		await expect(trigger).toHaveText(/Pro/)
		await expect(trigger).toHaveAttribute('aria-expanded', 'false')
		// The field's success tick sits in the control frame beside the chevron.
		const frame = trigger.locator('xpath=..')
		await expect(frame).toHaveAttribute('data-slot', 'control-frame')
		await expect(trigger.locator('[data-slot="frame-tick"]')).toBeVisible()
		// The keyboard opens the list on the chosen row, moves and picks.
		await trigger.focus()
		await page.keyboard.press('ArrowDown')
		await expect(trigger).toHaveAttribute('aria-expanded', 'true')
		await expect(list).toHaveAccessibleName(name)
		await expect(page.getByRole('option', { name: 'Pro' })).toBeFocused()
		await page.keyboard.press('ArrowDown')
		await page.keyboard.press('Enter')
		await waitClosed(page)
		await expect(trigger).toHaveText(/Team/)
		await expect(trigger).toBeFocused()
	}
	expect(errors).toEqual([])
})

// vercel-labs/ui#527, fixed in UI SDK 0.1.0-beta.7: the open list takes the
// trigger's accessible name, on each route the trigger is named by (its
// aria-label, an outside label element, a Field label).
test('the open list is named as the trigger is: aria-label, a label element, a Field label', async ({
	page,
}) => {
	const list = page.locator(`${content}:not([hidden])`)
	for (const [story, name] of [
		['fluid-select--fixture', 'Action'],
		['fluid-select--form', 'Fruit'],
		['fluid-select--in-field', 'Visibility'],
	] as const) {
		await open(page, story)
		await page.getByRole('combobox', { name }).click()
		await expect(list).toHaveAccessibleName(name)
		await expect(page.getByRole('listbox', { name })).toBeVisible()
	}
})

test('native attributes reach the trigger and the list; a preventDefault() handler stops UI SDK', async ({
	page,
}) => {
	await open(page, 'fluid-select--native')
	const trigger = page.getByRole('combobox', { name: 'Native' })
	await expect(trigger).toHaveAttribute('id', 'native-trigger')
	await expect(trigger).toHaveAttribute('data-probe', 'trigger')
	await expect(trigger).toHaveClass(/app-trigger/)
	expect(await style(trigger, 'min-width')).toBe('220px')
	// Glaze's own look survives beside the app's class and style.
	expect(await style(trigger, 'border-top-style')).toBe('solid')
	await trigger.focus()
	await page.keyboard.press('ArrowDown')
	await expect(page.locator('[data-readout="keys"]')).toHaveText('ArrowDown;')
	await expect(page.getByRole('listbox')).toHaveCount(0)
	await page.keyboard.press('Enter')
	const list = page.getByRole('listbox')
	await expect(list).toBeVisible()
	await expect(list).toHaveAttribute('data-probe', 'content')
	await expect(list).toHaveClass(/app-content/)
})

test('composed rows without items: the label appears once the rows have mounted', async ({
	page,
}) => {
	await open(page, 'fluid-select--composed')
	// In the browser the rows register on mount; server HTML shows the value
	// key (tests/ssr/hydration, components/select.md "Server HTML").
	await expect(page.getByRole('combobox', { name: 'Fruit' })).toContainText(
		'Banana',
	)
})

test('icon-only borderless trigger is a 36px square', async ({ page }) => {
	await open(page, 'fluid-select--icon-only')
	const trigger = page.getByRole('combobox', { name: 'Language' })
	const box = (await trigger.boundingBox())!
	expect(Math.round(box.width)).toBe(36)
	expect(Math.round(box.height)).toBe(36)
	expect(await style(trigger, 'border-top-color')).toBe('rgba(0, 0, 0, 0)')
})

// Motion: CSS on data-starting-style / data-ending-style
// (src/styles/popup.stylex.ts, shared with Popover). Frame shapes at the 5×
// tempo, one 1× check in time.

const slow = { tempo: '5' }
const moving = (frames: Frame[]) =>
	frames.filter((f) => f.opacity > 0.02 && f.opacity < 0.98)

async function cycle(page: Page, globals: Record<string, string> = slow) {
	await open(page, 'fluid-select--fixture', globals)
	const trigger = page.getByRole('combobox')
	await trigger.click()
	await settle(page)
	await page.keyboard.press('Escape')
	await waitClosed(page)
	await startFrames(page, content)
	await trigger.click()
	await settle(page)
	await page.keyboard.press('Escape')
	await waitClosed(page)
	return (await stopFrames(page)).frames
}

test('motion: the list unfolds on the spring and leaves on the exit tween', async ({
	page,
}) => {
	const frames = await cycle(page)
	const shown = frames.filter((f) => f.present)
	const enter = shown.filter((f) => !f.ending)
	const exit = shown.filter((f) => f.ending)
	expect(enter[0]!.starting).toBe(true)
	expect(enter[0]!.opacity).toBeLessThanOrEqual(0.02)
	expect(enter[0]!.y).toBe(-4)
	const mid = enter.find((f) => f.opacity > 0.3 && f.opacity < 0.7)
	expect(mid).toBeDefined()
	expect(mid!.sy).toBeGreaterThan(0.96)
	expect(mid!.sy).toBeLessThan(1)
	expect(enter.at(-1)).toMatchObject({ opacity: 1, y: 0, sy: 1 })
	expect(moving(exit).length).toBeGreaterThanOrEqual(4)
	expect(exit.at(-1)!.opacity).toBeLessThanOrEqual(0.02)
	expect(frames.at(-1)!.present).toBe(false)
})

test('motion: at 1× the exit lasts its token time', async ({ page }) => {
	const frames = await cycle(page, {})
	const exit = frames.filter((f) => f.present && f.ending)
	const gone = frames.find((f) => !f.present && f.t > exit[0]!.t)!
	const exitMs =
		Number(
			motionTokens({
				fast: { duration: 0.08, bounce: 0, exit: { duration: 0.06 } },
				moderate: { duration: 0.16, bounce: 0, exit: { duration: 0.12 } },
				slow: { duration: 0.24, bounce: 0.12, exit: { duration: 0.16 } },
			}).moderateExit,
		) * 1000
	expect(gone.t - exit[0]!.t).toBeGreaterThanOrEqual(exitMs * 0.9)
})

test('motion: reduced motion fades without the slide and the scale', async ({
	page,
}) => {
	await page.emulateMedia({ reducedMotion: 'reduce' })
	const frames = await cycle(page)
	const shown = frames.filter((f) => f.present)
	expect(shown.every((f) => f.y === 0 && f.sy === 1)).toBe(true)
	expect(moving(shown.filter((f) => !f.ending)).length).toBeGreaterThan(0)
	expect(moving(shown.filter((f) => f.ending)).length).toBeGreaterThan(0)
})

test('motion: a sheet gets no floating pose (UI SDK moves it)', async ({
	page,
}) => {
	await open(page, 'fluid-select--presentation', {}, { presentation: 'sheet' })
	await startFrames(page, content)
	await page.getByRole('combobox', { name: 'Fruit' }).click()
	await settle(page)
	const frames = (await stopFrames(page)).frames.filter((f) => f.present)
	expect(frames.length).toBeGreaterThan(0)
	expect(frames.every((f) => f.opacity === 1 && f.sy === 1)).toBe(true)
})

test.describe('forced colors', () => {
	test.use({ forcedColors: 'active' })
	test('the highlighted row, the edges and the keyboard ring use system colors', async ({
		page,
	}) => {
		await open(page, 'fluid-select--fixture')
		const trigger = page.getByRole('combobox')
		await trigger.focus()
		expect(await style(trigger, 'outline-style')).toBe('solid')
		await page.keyboard.press('ArrowDown')
		await settle(page)
		const row = page.getByRole('option', { name: 'Duplicate' })
		const other = page.getByRole('option', { name: 'Edit' })
		// The highlighted row takes the system Highlight (alpha aside), the
		// others do not.
		const rgb = (color: string) => color.match(/\d+/g)!.slice(0, 3).join(',')
		const highlight = await page.evaluate(() => {
			const probe = document.createElement('div')
			probe.style.backgroundColor = 'Highlight'
			document.body.append(probe)
			const color = getComputedStyle(probe).backgroundColor
			probe.remove()
			return color
		})
		expect(rgb(await style(row, 'background-color'))).toBe(rgb(highlight))
		expect(rgb(await style(other, 'background-color'))).not.toBe(rgb(highlight))
		expect(await style(row, 'outline-style')).toBe('solid')
		expect(await style(other, 'outline-style')).toBe('none')
		expect(await style(page.locator(content), 'border-top-style')).toBe('solid')
		expect(await style(page.locator(content), 'border-top-width')).not.toBe(
			'0px',
		)
	})
})

// Leak check on production builds (tests/storybook/leaks.ts).
test('leak: a select opened, picked, closed and unmounted leaves no detached parts', async ({
	page,
}) => {
	await openStory(page, 'fluid-select--fixture')
	await skipOnDevServer(page)
	const trigger = page.getByRole('combobox')
	for (const name of ['Edit', 'Copy link', 'Settings']) {
		await trigger.click()
		await page.waitForFunction(
			(selector) =>
				!!document.querySelector(selector)?.hasAttribute('data-open'),
			content,
		)
		await page.getByRole('option', { name }).click()
		await waitClosed(page)
	}
	await switchStory(page, 'fluid-button--variants')
	await page.waitForFunction(
		() => !document.querySelector('[data-slot^="select"]'),
	)
	await expect
		.poll(() => detachedElements(page, '[data-slot^="select"]'), {
			intervals: [100, 250, 500, 1000],
		})
		.toBe(0)
})

test('the leak check sees a trigger something still holds', async ({
	page,
}) => {
	await openStory(page, 'fluid-select--fixture')
	await skipOnDevServer(page)
	await page.evaluate(() => {
		;(globalThis as { held?: Element | null }).held = document.querySelector(
			'[data-slot="select-trigger"]',
		)
	})
	await switchStory(page, 'fluid-button--variants')
	await page.waitForFunction(
		() => !document.querySelector('[data-slot^="select"]'),
	)
	expect(await detachedElements(page, '[data-slot="select-trigger"]')).toBe(1)
})

test('search: typing filters the rows, the arrows move through what is left, Enter picks; nothing matching shows the empty line', async ({
	page,
}) => {
	const errors = await open(page, 'fluid-select--searchable')
	const search = page.getByRole('combobox', { name: 'Search languages' })
	const options = page.getByRole('option')
	await expect(options).toHaveCount(9)
	await search.click()
	await page.keyboard.type('an')
	// German, Italian, Japanese, Korean, Spanish: "an" in each.
	await expect(options).toHaveText([
		'German',
		'Italian',
		'Japanese',
		'Korean',
		'Spanish',
	])
	await expect(search).toBeFocused()
	// The first match is highlighted as the list narrows; one step down.
	await expect(options.first()).toHaveAttribute('data-highlighted', '')
	await page.keyboard.press('ArrowDown')
	await page.keyboard.press('Enter')
	await expect(page.locator('[data-readout="picked"]')).toHaveText('Italian')
	await waitClosed(page)
	// Opened again, the search is clear and every row is back.
	await page.getByRole('combobox', { name: 'Language' }).click()
	await expect(search).toHaveValue('')
	await expect(options).toHaveCount(9)
	await search.fill('zz')
	await expect(options).toHaveCount(0)
	await expect(page.getByText('No language found.')).toBeVisible()
	expect(errors).toEqual([])
})

test('search with emptyItems: the recent rows show until something is typed, and one can be picked', async ({
	page,
}) => {
	const errors = await open(page, 'fluid-select--searchable-recent')
	await page.getByRole('combobox', { name: 'Language' }).click()
	const options = page.getByRole('option')
	await expect(options).toHaveText(['Japanese', 'Korean'])
	await expect(page.getByText('Recent')).toBeVisible()
	await page.getByRole('option', { name: 'Korean' }).click()
	await expect(page.locator('[data-readout="picked"]')).toHaveText('Korean')
	await waitClosed(page)
	await page.getByRole('combobox', { name: 'Language' }).click()
	await page.getByRole('combobox', { name: 'Search languages' }).fill('ger')
	await expect(options).toHaveText(['German'])
	expect(errors).toEqual([])
})

test('search with multiple: rows toggle and the list stays open on the search', async ({
	page,
}) => {
	const errors = await open(page, 'fluid-select--searchable-multiple')
	await page.getByRole('combobox', { name: 'Labels' }).click()
	const search = page.getByRole('combobox', { name: 'Search' })
	await search.fill('do')
	await expect(page.getByRole('option')).toHaveText(['Docs'])
	await page.getByRole('option', { name: 'Docs' }).click()
	await expect(page.locator('[data-readout="picked"]')).toHaveText(
		'Bug,Feature,Docs',
	)
	await expect(search).toBeVisible()
	expect(errors).toEqual([])
})

test('underline variant draws a bottom rule only and darkens on focus and open', async ({
	page,
}) => {
	const errors = await open(page, 'fluid-select--underline')
	const fruit = page.getByRole('combobox', { name: 'Fruit', exact: true })
	const invalid = page.getByRole('combobox', { name: 'Required fruit' })

	expect(await style(fruit, 'border-top-width')).toBe('0px')
	expect(await style(fruit, 'border-left-width')).toBe('0px')
	expect(await style(fruit, 'border-right-width')).toBe('0px')
	expect(await style(fruit, 'border-bottom-width')).toBe('1px')
	expect(await style(fruit, 'border-top-left-radius')).toBe('0px')
	expect(await style(fruit, 'padding-left')).toBe('0px')

	const restRule = await style(fruit, 'border-bottom-color')
	const ink = await style(fruit, 'color')
	expect(restRule).not.toBe(ink)
	expect(await style(invalid, 'border-bottom-color')).not.toBe(restRule)

	await fruit.focus()
	await expect.poll(() => style(fruit, 'border-bottom-color')).toBe(ink)
	await fruit.click()
	await settle(page)
	expect(await style(fruit, 'border-bottom-color')).toBe(ink)
	expect(errors).toEqual([])
})
