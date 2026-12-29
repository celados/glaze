import type { Page } from '@playwright/test'

import { expect, test } from '@playwright/test'

import { collectFindings, type Finding } from '../diagnostics/sweep'
import { detachedElements, skipOnDevServer } from './leaks'
import { collectErrors, openStory, switchStory } from './story'

// Time Input on UI SDK (docs/ui-sdk-migration/components/time-input.md): the
// box, the segments, the clock, forms and Glaze's layering. Keyboard, focus
// and ARIA are the conformance contract (tests/conformance/time-input.contract.ts).

const story = (name: string) => `fluid-time-input--${name}`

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

test.describe('TimeInput', () => {
	test('typing 230 then P gives 14:30', async ({ page }) => {
		const done = await open(page, 'default')
		const group = page.getByRole('group', { name: 'Meeting time' })
		await group.getByRole('spinbutton', { name: 'hour' }).focus()
		await page.keyboard.type('230p')
		await expect(readout(page, 'value')).toHaveText('14:30')
		done()
	})

	test('a 24-hour clock has no AM or PM; seconds add a segment', async ({
		page,
	}) => {
		const done = await open(page, 'clock')
		await expect(
			page
				.getByRole('group', { name: '12-hour clock' })
				.getByRole('spinbutton', { name: 'AM/PM' }),
		).toHaveValue('PM')
		const day = page.getByRole('group', { name: '24-hour clock' })
		await expect(day.getByRole('spinbutton')).toHaveCount(2)
		await expect(day.getByRole('spinbutton', { name: 'hour' })).toHaveValue(
			'18',
		)
		await expect(
			page
				.getByRole('group', { name: 'With seconds' })
				.getByRole('spinbutton', { name: 'second' }),
		).toHaveValue('30')
		done()
	})

	test('a time outside min and max is invalid: the box rings, the form is blocked', async ({
		page,
	}) => {
		const done = await open(page, 'invalid')
		const box = page.locator('[data-slot="time-input"]')
		await expect(box).toHaveAttribute('data-invalid', '')
		const ring = await box.evaluate((n) => getComputedStyle(n).borderTopColor)
		const hour = page.getByRole('spinbutton', { name: 'hour' })
		await hour.focus()
		// 10 AM, inside the opening hours.
		await page.keyboard.type('10a')
		await expect(box).not.toHaveAttribute('data-invalid', '')
		await page.mouse.click(600, 600)
		await expect
			.poll(() => box.evaluate((n) => getComputedStyle(n).borderTopColor))
			.not.toBe(ring)
		done()
	})

	test('disabled is dimmed and unfocusable; read-only keeps its time', async ({
		page,
	}) => {
		const done = await open(page, 'disabled')
		await expect(
			page
				.getByRole('group', { name: 'Disabled' })
				.getByRole('spinbutton', { name: 'hour' }),
		).toBeDisabled()
		const hour = page
			.getByRole('group', { name: 'Read-only' })
			.getByRole('spinbutton', { name: 'hour' })
		await hour.focus()
		await page.keyboard.press('ArrowUp')
		await expect(hour).toHaveValue('09')
		done()
	})

	test('a form submits the 24-hour time; Reset restores', async ({ page }) => {
		const done = await open(page, 'form')
		const hour = page.getByRole('spinbutton', { name: 'hour' })
		await hour.focus()
		await page.keyboard.press('ArrowUp')
		await page.getByRole('button', { name: 'Set', exact: true }).click()
		await expect(readout(page, 'submitted')).toHaveText('alarm=08:15')
		await page.getByRole('button', { name: 'Reset' }).click()
		await expect(hour).toHaveValue('07')
		done()
	})

	test('a controller sets and clears the time', async ({ page }) => {
		const done = await open(page, 'controller')
		await page.getByRole('button', { name: 'Noon' }).click()
		await expect(readout(page, 'value')).toHaveText('12:00')
		await page.getByRole('button', { name: 'Clear' }).click()
		await expect(readout(page, 'value')).toHaveText('null')
		done()
	})

	test('composed from the layers: the same group, segments and keys as the pre-bound input', async ({
		page,
	}) => {
		const done = await open(page, 'composed-from-the-layers')
		for (const name of ['Composed', 'Pre-bound']) {
			const minute = page
				.getByRole('group', { name })
				.getByRole('spinbutton', { name: 'minute' })
			await expect(minute).toHaveValue('30')
			await minute.focus()
			await page.keyboard.press('ArrowDown')
			await expect(minute).toHaveValue('29')
		}
		done()
	})

	test('unmounting leaves no time input alive', async ({ page }) => {
		const done = await open(page, 'default')
		await skipOnDevServer(page)
		for (let round = 0; round < 5; round++) {
			await switchStory(page, 'fluid-button--variants')
			await page.waitForFunction(
				() => !document.querySelector('[data-slot="time-input"]'),
			)
			await switchStory(page, story('default'))
			await page.waitForFunction(
				() => !!document.querySelector('[data-slot="time-input"]'),
			)
		}
		await switchStory(page, 'fluid-button--variants')
		await page.waitForFunction(
			() => !document.querySelector('[data-slot="time-input"]'),
		)
		await expect
			.poll(() => detachedElements(page, '[data-slot^="time-input"]'))
			.toBe(0)
		done()
	})
})
