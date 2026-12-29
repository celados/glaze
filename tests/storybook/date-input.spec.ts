import type { Page } from '@playwright/test'

import { expect, test } from '@playwright/test'

import { collectFindings, type Finding } from '../diagnostics/sweep'
import { detachedElements, skipOnDevServer } from './leaks'
import { collectErrors, openStory, switchStory } from './story'

// Date Input on UI SDK (docs/ui-sdk-migration/components/date-input.md): the
// box, the segments, forms and Glaze's layering. Keyboard, focus and ARIA are
// the conformance contract (tests/conformance/date-input.contract.ts).

const story = (name: string) => `fluid-date-input--${name}`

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
const css = (page: Page, selector: string, property: string, nth = 0) =>
	page
		.locator(selector)
		.nth(nth)
		.evaluate((n, p) => getComputedStyle(n).getPropertyValue(p), property)

test.describe('DateInput', () => {
	test('typing fills each segment, moves on and reports the date once', async ({
		page,
	}) => {
		const done = await open(page, 'default')
		const group = page.getByRole('group', { name: 'Start date' })
		await group.getByRole('spinbutton', { name: 'month' }).focus()
		await page.keyboard.type('12252027')
		await expect(readout(page, 'value')).toHaveText('2027-12-25')
		await expect(readout(page, 'reason')).toHaveText('input-change')
		await expect(group.getByRole('spinbutton', { name: 'year' })).toBeFocused()
		done()
	})

	test('a press on the box or its label focuses a segment, and the box rings', async ({
		page,
	}) => {
		const done = await open(page, 'default')
		const box = '[data-slot="date-input"]'
		const rest = await css(page, box, 'border-top-color')
		const rect = (await page.locator(box).boundingBox())!
		await page.mouse.click(rect.x + rect.width - 20, rect.y + rect.height / 2)
		await expect(page.getByRole('spinbutton', { name: 'year' })).toBeFocused()
		await expect.poll(() => css(page, box, 'border-top-color')).not.toBe(rest)
		await page.getByText('Start date').click()
		await expect(page.getByRole('spinbutton', { name: 'month' })).toBeFocused()
		done()
	})

	test('a locale orders the segments its own way', async ({ page }) => {
		const done = await open(page, 'locale')
		const types = await page
			.locator('[data-slot="date-input-segment"]:not([data-type="literal"])')
			.evaluateAll((nodes) => nodes.map((n) => n.getAttribute('data-type')))
		expect(types).toEqual(['day', 'month', 'year'])
		await expect(page.locator('[data-type="literal"]').first()).toHaveText('.')
		done()
	})

	test('a date and time takes hours, minutes and AM or PM', async ({
		page,
	}) => {
		const done = await open(page, 'date-time')
		const period = page.getByRole('spinbutton', { name: 'AM/PM' })
		await expect(period).toHaveValue('PM')
		await period.focus()
		await page.keyboard.press('a')
		await expect(period).toHaveValue('AM')
		await expect(page.getByRole('spinbutton', { name: 'minute' })).toHaveValue(
			'30',
		)
		done()
	})

	test('out of range, unavailable or an invalid field: the box rings in danger', async ({
		page,
	}) => {
		const done = await open(page, 'invalid')
		const box = '[data-slot="date-input"]'
		for (const nth of [0, 1, 2])
			await expect(page.locator(box).nth(nth)).toHaveAttribute(
				'data-invalid',
				'',
			)
		const invalid = await css(page, box, 'border-top-color', 0)
		await openStory(page, story('empty'))
		expect(await css(page, box, 'border-top-color')).not.toBe(invalid)
		done()
	})

	test('disabled is dimmed and unfocusable; read-only takes focus but keeps its date', async ({
		page,
	}) => {
		const done = await open(page, 'disabled')
		const disabled = page.getByRole('group', { name: 'Disabled' })
		await expect(
			disabled.getByRole('spinbutton', { name: 'month' }),
		).toBeDisabled()
		expect(await css(page, '[data-slot="date-input"]', 'opacity')).toBe('0.5')
		const month = page
			.getByRole('group', { name: 'Read-only' })
			.getByRole('spinbutton', { name: 'month' })
		await month.focus()
		await page.keyboard.press('ArrowUp')
		await expect(month).toHaveValue('11')
		done()
	})

	test('a form submits ISO dates; required blocks an empty one; Reset restores', async ({
		page,
	}) => {
		const done = await open(page, 'form')
		const book = page.getByRole('button', { name: 'Book' })
		await book.click()
		await expect(readout(page, 'submitted')).toHaveText('none')
		const arrival = page.getByRole('group', { name: 'Arrival' })
		await arrival.getByRole('spinbutton', { name: 'month' }).focus()
		await page.keyboard.type('11052026')
		await book.click()
		await expect(readout(page, 'submitted')).toHaveText(
			'arrival=2026-11-05&departure=2026-11-09',
		)
		await page.getByRole('button', { name: 'Reset' }).click()
		await expect(
			arrival.getByRole('spinbutton', { name: 'month' }),
		).toHaveValue('')
		done()
	})

	test('a controller sets and clears the date', async ({ page }) => {
		const done = await open(page, 'controller')
		await page.getByRole('button', { name: 'Christmas Eve' }).click()
		await expect(readout(page, 'value')).toHaveText('2026-12-24')
		await page.getByRole('button', { name: 'Clear' }).click()
		await expect(readout(page, 'value')).toHaveText('null')
		done()
	})

	test('a successful field shows the tick at the end; right to left keeps the order', async ({
		page,
	}) => {
		const done = await open(page, 'toned')
		const tick = page.locator('[data-slot="frame-tick"]')
		await expect(tick).toBeVisible()
		const box = (await page
			.locator('[data-slot="date-input"]')
			.first()
			.boundingBox())!
		const mark = (await tick.boundingBox())!
		expect(box.x + box.width - (mark.x + mark.width)).toBeLessThan(16)
		const rtl = page.getByRole('group', { name: 'Right to left' })
		const month = (await rtl
			.getByRole('spinbutton', { name: 'month' })
			.boundingBox())!
		const year = (await rtl
			.getByRole('spinbutton', { name: 'year' })
			.boundingBox())!
		expect(month.x).toBeGreaterThan(year.x)
		done()
	})

	test('composed from the layers: the same group, segments and keys as the pre-bound input', async ({
		page,
	}) => {
		const done = await open(page, 'composed-from-the-layers')
		for (const name of ['Composed', 'Pre-bound']) {
			const day = page
				.getByRole('group', { name })
				.getByRole('spinbutton', { name: 'day' })
			await expect(day).toHaveValue('02')
			await day.focus()
			await page.keyboard.press('ArrowUp')
			await expect(day).toHaveValue('03')
		}
		done()
	})

	test('unmounting leaves no date input alive', async ({ page }) => {
		const done = await open(page, 'default')
		await skipOnDevServer(page)
		for (let round = 0; round < 5; round++) {
			await switchStory(page, 'fluid-button--variants')
			await page.waitForFunction(
				() => !document.querySelector('[data-slot="date-input"]'),
			)
			await switchStory(page, story('default'))
			await page.waitForFunction(
				() => !!document.querySelector('[data-slot="date-input"]'),
			)
		}
		await switchStory(page, 'fluid-button--variants')
		await page.waitForFunction(
			() => !document.querySelector('[data-slot="date-input"]'),
		)
		await expect
			.poll(() => detachedElements(page, '[data-slot^="date-input"]'))
			.toBe(0)
		done()
	})
})
