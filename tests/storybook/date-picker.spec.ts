import type { Locator, Page } from '@playwright/test'

import { expect, test } from '@playwright/test'

import { collectFindings, type Finding } from '../diagnostics/sweep'
import { detachedElements, skipOnDevServer } from './leaks'
import { collectErrors, openStory, switchStory } from './story'

// Date Picker on UI SDK (docs/ui-sdk-migration/components/date-picker.md):
// typing, picking, ranges, presets, Clear, bounds, forms and Glaze's
// layering. Keyboard, focus, ARIA and the exit are the conformance contract
// (tests/conformance/date-picker.contract.ts).

const story = (name: string) => `fluid-date-picker--${name}`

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
const content = (page: Page) =>
	page.locator('[data-slot="date-picker-content"]')
const day = (page: Page, date: string) =>
	content(page)
		.locator(`[data-slot="calendar-day"][data-value="${date}"]`)
		.first()
const trigger = (scope: Page | Locator) =>
	scope.locator('[data-slot="date-picker-trigger"]').first()
const style = (locator: Locator, property: string) =>
	locator.evaluate((n, p) => getComputedStyle(n).getPropertyValue(p), property)

test.describe('DatePicker', () => {
	test('a pick from the calendar sets the date, formats it and closes', async ({
		page,
	}) => {
		const done = await open(page, 'default')
		const input = page.getByRole('textbox', { name: 'Due date' })
		await expect(input).toHaveValue('10/14/2026')
		await trigger(page).click()
		await expect(content(page)).toBeVisible()
		await day(page, '2026-10-22').click()
		await expect(readout(page, 'value')).toHaveText('2026-10-22')
		await expect(readout(page, 'reason')).toHaveText('item-press')
		await expect(content(page)).toHaveCount(0)
		await expect(input).toHaveValue('10/22/2026')
		done()
	})

	test('typed text is read in the locale order on Enter; text that is not a date keeps the value', async ({
		page,
	}) => {
		const done = await open(page, 'default')
		const input = page.getByRole('textbox', { name: 'Due date' })
		await input.fill('11/3/2026')
		await input.press('Enter')
		await expect(input).toHaveValue('11/03/2026')
		await expect(readout(page, 'value')).toHaveText('2026-11-03')
		await expect(readout(page, 'reason')).toHaveText('input-commit')
		const ring = await style(
			page.locator('[data-slot="control-frame"]').first(),
			'border-top-color',
		)
		await input.fill('not a date')
		await input.press('Enter')
		await expect(input).toHaveAttribute('aria-invalid', 'true')
		await expect(readout(page, 'value')).toHaveText('2026-11-03')
		await input.blur()
		await expect
			.poll(() =>
				style(
					page.locator('[data-slot="control-frame"]').first(),
					'border-top-color',
				),
			)
			.not.toBe(ring)
		done()
	})

	test('Clear empties the value, focuses the input and hides until there is a date', async ({
		page,
	}) => {
		const done = await open(page, 'default')
		const clear = page.getByRole('button', { name: 'Clear date' })
		await clear.click()
		await expect(readout(page, 'value')).toHaveText('none')
		await expect(page.getByRole('textbox', { name: 'Due date' })).toBeFocused()
		await expect(clear).toBeHidden()
		done()
	})

	test('the placeholder shows while empty; no clear button', async ({
		page,
	}) => {
		const done = await open(page, 'empty')
		const input = page.getByRole('textbox', { name: 'Start date' })
		await expect(input).toHaveAttribute('placeholder', 'MM/DD/YYYY')
		await expect(page.getByRole('button', { name: 'Clear date' })).toBeHidden()
		done()
	})

	test('a range: two inputs, two months; two picks across the months set it and close', async ({
		page,
	}) => {
		const done = await open(page, 'range')
		await expect(page.getByRole('textbox', { name: 'Check in' })).toHaveValue(
			'10/12/2026',
		)
		await expect(page.getByRole('textbox', { name: 'Check out' })).toHaveValue(
			'10/16/2026',
		)
		await trigger(page).click()
		await expect(content(page).getByRole('grid')).toHaveCount(2)
		await day(page, '2026-10-28').click()
		await expect(content(page)).toBeVisible()
		await day(page, '2026-11-03').click()
		await expect(readout(page, 'value')).toHaveText('2026-10-28 → 2026-11-03')
		await expect(content(page)).toHaveCount(0)
		done()
	})

	test('a preset sets its range and closes; reopened, it shows pressed', async ({
		page,
	}) => {
		const done = await open(page, 'presets')
		await trigger(page).click()
		const week = page.getByRole('button', { name: 'Last 7 days' })
		const rest = await style(week, 'background-color')
		await week.click()
		await expect(readout(page, 'value')).toHaveText('2026-10-10 → 2026-10-16')
		await expect(content(page)).toHaveCount(0)
		await trigger(page).click()
		await expect(week).toHaveAttribute('aria-pressed', 'true')
		await page.mouse.move(0, 0)
		await expect.poll(() => style(week, 'background-color')).not.toBe(rest)
		await expect(
			page.getByRole('button', { name: 'Last 30 days' }),
		).toHaveAttribute('aria-pressed', 'false')
		done()
	})

	test('bounds: days outside and weekends cannot be picked; a typed Saturday is invalid', async ({
		page,
	}) => {
		const done = await open(page, 'bounds')
		const input = page.getByRole('textbox', { name: 'Delivery date' })
		await trigger(page).click()
		await expect(day(page, '2026-10-02')).toHaveAttribute(
			'aria-disabled',
			'true',
		)
		await expect(day(page, '2026-10-17')).toHaveAttribute(
			'aria-disabled',
			'true',
		)
		await page.keyboard.press('Escape')
		await input.fill('10/17/2026')
		await input.press('Enter')
		await expect(input).toHaveAttribute('aria-invalid', 'true')
		await input.fill('10/19/2026')
		await input.press('Enter')
		await expect(input).not.toHaveAttribute('aria-invalid', 'true')
		done()
	})

	test('an invalid field: the danger ring and the error describing the input', async ({
		page,
	}) => {
		const done = await open(page, 'invalid')
		const input = page.getByRole('textbox', { name: 'Renewal' })
		await expect(input).toHaveAttribute('aria-invalid', 'true')
		await expect(input).toHaveAccessibleDescription(
			"The renewal can't be in the past.",
		)
		done()
	})

	test('disabled is dimmed and never opens; read-only opens but picks nothing', async ({
		page,
	}) => {
		const done = await open(page, 'disabled')
		const frames = page.locator('[data-slot="control-frame"]')
		expect(await style(frames.first(), 'opacity')).toBe('0.5')
		await expect(
			page.getByRole('button', { name: 'Choose disabled date' }),
		).toBeDisabled()
		await page.getByRole('button', { name: 'Choose read-only date' }).click()
		await expect(content(page)).toBeVisible()
		await day(page, '2026-10-20').click()
		await expect(page.getByRole('textbox', { name: 'Read-only' })).toHaveValue(
			'10/16/2026',
		)
		done()
	})

	test('a form submits ISO dates; required blocks an empty one; Reset restores', async ({
		page,
	}) => {
		const done = await open(page, 'form')
		const submit = page.getByRole('button', { name: 'Submit' })
		await submit.click()
		await expect(readout(page, 'submitted')).toHaveText('none')
		await expect(page.getByText('Choose a due date.')).toBeVisible()
		const due = page.getByRole('textbox', { name: 'Due date' })
		await due.fill('10/30/2026')
		await due.press('Tab')
		await submit.click()
		await expect(readout(page, 'submitted')).toHaveText(
			'due=2026-10-30&from=2026-10-12&to=2026-10-16',
		)
		await page.getByRole('textbox', { name: 'Stay to' }).fill('10/20/2026')
		await page.getByRole('button', { name: 'Reset' }).click()
		await expect(page.getByRole('textbox', { name: 'Stay to' })).toHaveValue(
			'10/16/2026',
		)
		done()
	})

	test('a controller sets the date and opens the calendar from outside', async ({
		page,
	}) => {
		const done = await open(page, 'controller')
		await page.getByRole('button', { name: 'Choose Christmas' }).click()
		await expect(readout(page, 'value')).toHaveText('2026-12-25')
		await page.getByRole('button', { name: 'Open calendar' }).click()
		await expect(content(page)).toBeVisible()
		await expect(
			content(page).getByRole('heading', { name: 'December 2026' }),
		).toBeVisible()
		done()
	})

	test('a locale writes its own dates, the arrows take their names; right to left the trigger sits on the left', async ({
		page,
	}) => {
		const done = await open(page, 'locale')
		await expect(
			page.getByRole('textbox', { name: 'Fälligkeitsdatum' }),
		).toHaveValue('16.10.2026')
		await page.getByRole('button', { name: 'Kalender öffnen' }).click()
		await expect(
			content(page).getByRole('button', { name: 'Vormonat' }),
		).toBeVisible()
		await page.keyboard.press('Escape')
		await expect(content(page)).toHaveCount(0)
		const rtl = page.locator('[dir="rtl"]')
		const input = (await rtl.getByRole('textbox').boundingBox())!
		const button = (await trigger(rtl).boundingBox())!
		expect(button.x).toBeLessThan(input.x)
		done()
	})

	test('compact is the compact control height', async ({ page }) => {
		const done = await open(page, 'compact')
		const [compact, regular] = await page
			.locator('[data-slot="control-frame"]')
			.evaluateAll((nodes) =>
				nodes.map((n) => n.getBoundingClientRect().height),
			)
		expect(compact).toBeLessThan(regular!)
		expect(regular).toBe(36)
		done()
	})

	test('composed from the layers: the same names, panel and picks as the pre-bound picker', async ({
		page,
	}) => {
		const done = await open(page, 'composed-from-the-layers')
		for (const name of ['Composed', 'Pre-bound']) {
			const input = page.getByRole('textbox', { name })
			await expect(input).toHaveValue('10/14/2026')
			await page
				.getByRole('button', {
					name: new RegExp(`^Choose ${name.toLowerCase()} date`),
				})
				.click()
			await expect(content(page)).toBeVisible()
			await expect(
				page.getByRole('gridcell', { name: 'Wednesday, October 14, 2026' }),
			).toBeFocused()
			await page.keyboard.press('ArrowRight')
			await page.keyboard.press('Enter')
			await expect(content(page)).toHaveCount(0)
			await expect(input).toHaveValue('10/15/2026')
		}
		done()
	})

	test('unmounting leaves no date picker alive', async ({ page }) => {
		const done = await open(page, 'default')
		await skipOnDevServer(page)
		await trigger(page).click()
		await day(page, '2026-10-20').click()
		for (let round = 0; round < 5; round++) {
			await switchStory(page, 'fluid-button--variants')
			await page.waitForFunction(
				() => !document.querySelector('[data-slot="date-picker"]'),
			)
			await switchStory(page, story('default'))
			await page.waitForFunction(
				() => !!document.querySelector('[data-slot="date-picker"]'),
			)
		}
		await switchStory(page, 'fluid-button--variants')
		await page.waitForFunction(
			() => !document.querySelector('[data-slot="date-picker"]'),
		)
		await expect
			.poll(() => detachedElements(page, '[data-slot^="date-picker"]'))
			.toBe(0)
		done()
	})
})
