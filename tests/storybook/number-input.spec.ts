import type { Page } from '@playwright/test'

import { expect, test } from '@playwright/test'

import { collectFindings, type Finding } from '../diagnostics/sweep'
import { detachedElements, skipOnDevServer } from './leaks'
import { collectErrors, openStory, switchStory } from './story'

// Number Input on UI SDK (docs/ui-sdk-migration/components/number-input.md):
// the box, the step buttons, the scrub, forms and Glaze's layering. Keyboard,
// focus and ARIA are the conformance contract
// (tests/conformance/number-input.contract.ts).

const story = (name: string) => `fluid-number-input--${name}`

async function open(page: Page, name: string) {
	const errors = collectErrors(page)
	const findings: Finding[] = []
	collectFindings(page, () => name, findings)
	await openStory(page, story(name))
	return () => {
		expect(errors).toEqual([])
		expect(findings).toEqual([])
	}
}

const readout = (page: Page, name: string) =>
	page.locator(`[data-readout="${name}"]`)
const css = (page: Page, selector: string, property: string) =>
	page
		.locator(selector)
		.first()
		.evaluate((n, p) => getComputedStyle(n).getPropertyValue(p), property)

test.describe('NumberInput', () => {
	test('the step buttons step and stop at the bounds, where they are disabled', async ({
		page,
	}) => {
		const done = await open(page, 'default')
		const input = page.getByRole('textbox', { name: 'Tickets' })
		const decrease = page.getByRole('button', { name: 'Decrease' })
		const increase = page.getByRole('button', { name: 'Increase' })
		await expect(input).toHaveValue('2')
		await decrease.click()
		await expect(input).toHaveValue('1')
		await expect(readout(page, 'commit')).toHaveText('1 decrement-press')
		await expect(decrease).toBeDisabled()
		await expect(decrease).toHaveAttribute('data-at-bound', '')
		for (let i = 0; i < 9; i++) await increase.click()
		await expect(input).toHaveValue('10')
		await expect(increase).toBeDisabled()
		done()
	})

	test('dragging the label scrubs the value, the box pressed until it ends', async ({
		page,
	}) => {
		const done = await open(page, 'default')
		const group = '[data-slot="number-input-group"]'
		const rest = await css(page, group, 'background-color')
		const handle = (await page
			.locator('[data-slot="number-input-scrub-area"]')
			.boundingBox())!
		await page.mouse.move(handle.x + 8, handle.y + 4)
		await page.mouse.down()
		await page.mouse.move(handle.x + 28, handle.y + 4, { steps: 5 })
		const pressed = await css(page, group, 'background-color')
		await page.mouse.up()
		expect(pressed).not.toBe(rest)
		await expect(readout(page, 'value')).toHaveText('7')
		await expect(readout(page, 'commit')).toHaveText('7 scrub')
		await expect.poll(() => css(page, group, 'background-color')).toBe(rest)
		done()
	})

	test('a press on the box outside the input focuses the input', async ({
		page,
	}) => {
		const done = await open(page, 'default')
		const box = (await page
			.locator('[data-slot="number-input-group"]')
			.boundingBox())!
		await page.mouse.click(box.x + box.width - 48, box.y + box.height / 2)
		await expect(page.getByRole('textbox', { name: 'Tickets' })).toBeFocused()
		done()
	})

	test('a press on a handle inside the box scrubs; one without travel edits', async ({
		page,
	}) => {
		const done = await open(page, 'channels')
		const x = page.getByRole('textbox', { name: 'X position' })
		const handle = (await page
			.locator('[data-slot="number-input-scrub-area"]')
			.first()
			.boundingBox())!
		const y = handle.y + handle.height / 2
		await page.mouse.move(handle.x + handle.width / 2, y)
		await page.mouse.down()
		await page.mouse.move(handle.x + 40, y, { steps: 8 })
		await page.mouse.up()
		await expect(x).not.toHaveValue('120')
		await expect(x).not.toBeFocused()
		await page.mouse.click(handle.x + handle.width / 2, y)
		await expect(x).toBeFocused()
		done()
	})

	test('typed text is read in the format on Enter, which keeps focus', async ({
		page,
	}) => {
		const done = await open(page, 'currency')
		const input = page.getByRole('textbox', { name: 'Price' })
		await expect(input).toHaveValue('$19.99')
		await input.fill('5')
		await input.press('Enter')
		await expect(input).toHaveValue('$5.00')
		await expect(input).toBeFocused()
		done()
	})

	test('a locale reads and writes its own figures', async ({ page }) => {
		const done = await open(page, 'locale')
		const input = page.getByRole('textbox', { name: 'Distance' })
		await expect(input).toHaveValue('1.234,5')
		await input.fill('2.000,46')
		await input.press('Enter')
		// Snapped to the 0.1 step.
		await expect(input).toHaveValue('2.000,5')
		done()
	})

	test('disabled is dimmed and out of reach; read-only takes focus but keeps its value', async ({
		page,
	}) => {
		const done = await open(page, 'disabled')
		const disabled = page.getByRole('textbox', { name: 'Disabled' })
		await expect(disabled).toBeDisabled()
		expect(
			await page
				.locator('[data-slot="number-input-group"]')
				.first()
				.evaluate((n) => getComputedStyle(n).opacity),
		).toBe('0.5')
		const readOnly = page.getByRole('textbox', { name: 'Read-only' })
		await readOnly.focus()
		await page.keyboard.press('ArrowUp')
		await expect(readOnly).toHaveValue('3')
		await expect(
			page.getByRole('button', { name: 'Increase' }).nth(1),
		).toBeDisabled()
		done()
	})

	test('invalid: the input is marked and described by the error', async ({
		page,
	}) => {
		const done = await open(page, 'invalid')
		const input = page.getByRole('textbox', { name: 'Guests' })
		await expect(input).toHaveAttribute('aria-invalid', 'true')
		await expect(input).toHaveAccessibleDescription('The room seats 12.')
		const ring = await css(
			page,
			'[data-slot="number-input-group"]',
			'border-top-color',
		)
		await input.focus()
		await expect
			.poll(() =>
				css(page, '[data-slot="number-input-group"]', 'border-top-color'),
			)
			.not.toBe(ring)
		done()
	})

	test('a form submits the number unformatted; required blocks an empty one; Reset restores', async ({
		page,
	}) => {
		const done = await open(page, 'form')
		const submitted = readout(page, 'submitted')
		await page.getByRole('button', { name: 'Continue' }).click()
		await expect(submitted).toHaveText('none')
		await expect(page.getByText('Enter your age.')).toBeVisible()
		const age = page.getByRole('textbox', { name: 'Age' })
		await age.fill('30')
		await page.getByRole('button', { name: 'Continue' }).click()
		await expect(submitted).toHaveText('age=30&budget=1500')
		await page.getByRole('textbox', { name: 'Budget' }).fill('2000')
		await page.getByRole('button', { name: 'Reset' }).click()
		await expect(page.getByRole('textbox', { name: 'Budget' })).toHaveValue(
			'$1,500.00',
		)
		done()
	})

	test('a controller steps the value from outside', async ({ page }) => {
		const done = await open(page, 'controller')
		await page.getByRole('button', { name: 'Add ten' }).click()
		await expect(readout(page, 'value')).toHaveText('15')
		await page.getByRole('button', { name: 'Empty' }).click()
		await expect(readout(page, 'value')).toHaveText('null')
		await expect(page.getByRole('textbox', { name: 'Count' })).toHaveValue('')
		done()
	})

	for (const [globals, side, inset] of [
		[{}, 28, 4],
		[{ size: 'compact' }, 24, 2],
	] as const)
		test(`the steppers trail the value, ${side}px squares ${inset}px in, corners nested at ${JSON.stringify(globals)}`, async ({
			page,
		}) => {
			const errors = collectErrors(page)
			await openStory(page, story('default'), globals)
			const look = await page.evaluate(() => {
				const group = document.querySelector<HTMLElement>(
					'[data-slot="number-input-group"]',
				)!
				const input = group.querySelector('input')!
				const [decrease, increase] = group.querySelectorAll('button')
				const box = (el: Element) => el.getBoundingClientRect()
				const radius = (el: Element) =>
					Number.parseFloat(getComputedStyle(el).borderTopLeftRadius)
				return {
					order: [
						box(input).right <= box(decrease!).left,
						box(decrease!).right <= box(increase!).left,
					],
					size: [box(decrease!).width, box(increase!).height],
					inset: [
						box(group).right - box(increase!).right,
						box(increase!).top - box(group).top,
					],
					radii: [radius(group), radius(increase!)],
				}
			})
			expect(look.order).toEqual([true, true])
			expect(look.size).toEqual([side, side])
			expect(look.inset).toEqual([inset, inset])
			expect(look.radii[1]).toBe(Math.max(0, look.radii[0]! - inset))
			expect(errors).toEqual([])
		})

	test('one hover fill glides between the steppers and skips the one at its bound; a stepper paints only on press', async ({
		page,
	}) => {
		const done = await open(page, 'default')
		const group = page.locator('[data-slot="number-input-group"]')
		const highlight = group.locator('[data-slot="fluid-hover-highlight"]')
		const decrease = page.getByRole('button', { name: 'Decrease' })
		const increase = page.getByRole('button', { name: 'Increase' })
		const over = async (target: typeof increase) => {
			if ((await highlight.count()) === 0) return false
			const [a, b] = [
				(await highlight.boundingBox())!,
				(await target.boundingBox())!,
			]
			const shown = await highlight.evaluate(
				(n) => getComputedStyle(n).opacity !== '0',
			)
			return shown && Math.abs(a.x - b.x) < 1 && Math.abs(a.width - b.width) < 1
		}
		await increase.hover()
		await expect.poll(() => over(increase)).toBe(true)
		expect(
			await increase.evaluate((n) => getComputedStyle(n).backgroundColor),
		).toBe('rgba(0, 0, 0, 0)')
		await decrease.hover()
		await expect.poll(() => over(decrease)).toBe(true)
		await decrease.click()
		await expect(decrease).toBeDisabled()
		await expect.poll(() => over(decrease)).toBe(false)
		await expect(decrease).not.toHaveAttribute('data-fluid-hover-active')
		done()
	})

	test('a successful field shows the tick; right to left the buttons swap sides', async ({
		page,
	}) => {
		const done = await open(page, 'toned')
		await expect(page.locator('[data-slot="frame-tick"]')).toHaveCount(1)
		await expect(page.locator('[data-slot="frame-tick"]')).toBeVisible()
		const rtl = page.locator('[dir="rtl"]')
		const decrease = (await rtl
			.getByRole('button', { name: 'Decrease' })
			.boundingBox())!
		const increase = (await rtl
			.getByRole('button', { name: 'Increase' })
			.boundingBox())!
		expect(decrease.x).toBeGreaterThan(increase.x)
		done()
	})

	test('composed from the layers: the same roles, names and steps as the pre-bound input', async ({
		page,
	}) => {
		const done = await open(page, 'composed-from-the-layers')
		for (const [index, name] of ['Composed', 'Pre-bound'].entries()) {
			const input = page.getByRole('textbox', { name })
			await expect(input).toHaveValue('3')
			await page.getByRole('button', { name: 'Increase' }).nth(index).click()
			await expect(input).toHaveValue('4')
			await input.focus()
			await page.keyboard.press('End')
			await expect(input).toHaveValue('5')
			await expect(
				page.getByRole('button', { name: 'Increase' }).nth(index),
			).toBeDisabled()
		}
		done()
	})

	test('suffix sits muted inside the box and forwards clicks to the input', async ({
		page,
	}) => {
		const done = await open(page, 'suffix')
		const order = page.getByRole('textbox', { name: 'Order size' })
		const shares = page.getByText('shares', { exact: true })
		const increase = page.getByRole('button', { name: 'Increase' })
		await expect(shares).toBeVisible()

		const [orderBox, sharesBox, incBox] = await Promise.all([
			order.boundingBox(),
			shares.boundingBox(),
			increase.boundingBox(),
		])
		expect(sharesBox!.x).toBeGreaterThanOrEqual(orderBox!.x + orderBox!.width)
		expect(sharesBox!.x + sharesBox!.width).toBeLessThanOrEqual(incBox!.x)
		// Clicking the suffix focuses the input (ControlFrame forwarding).
		await shares.click()
		await expect(order).toBeFocused()

		const timeout = page.getByRole('textbox', { name: 'Timeout' })
		const suffix = page.getByText('ms', { exact: true })
		const [timeBox, sufBox] = await Promise.all([
			timeout.boundingBox(),
			suffix.boundingBox(),
		])
		expect(sufBox!.x).toBeGreaterThanOrEqual(timeBox!.x + timeBox!.width)
		await suffix.click()
		await expect(timeout).toBeFocused()
		done()
	})

	test('unmounting leaves no number input alive', async ({ page }) => {
		const done = await open(page, 'default')
		await skipOnDevServer(page)
		await page.getByRole('button', { name: 'Increase' }).click()
		for (let round = 0; round < 5; round++) {
			await switchStory(page, 'fluid-button--variants')
			await page.waitForFunction(
				() => !document.querySelector('[data-slot="number-input"]'),
			)
			await switchStory(page, story('default'))
			await page.waitForFunction(
				() => !!document.querySelector('[data-slot="number-input"]'),
			)
		}
		await switchStory(page, 'fluid-button--variants')
		await page.waitForFunction(
			() => !document.querySelector('[data-slot="number-input"]'),
		)
		await expect
			.poll(() => detachedElements(page, '[data-slot^="number-input"]'))
			.toBe(0)
		done()
	})
})
