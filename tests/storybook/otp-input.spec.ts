import type { Page } from '@playwright/test'

import { expect, test } from '@playwright/test'

import { collectFindings, type Finding } from '../diagnostics/sweep'
import { detachedElements, skipOnDevServer } from './leaks'
import { collectErrors, openStory, switchStory } from './story'

// OTP Input on UI SDK (docs/ui-sdk-migration/components/otp-input.md): the
// slots, the caret, forms and Glaze's layering. Keyboard, focus and ARIA are
// the conformance contract (tests/conformance/otp-input.contract.ts).

const story = (name: string) => `fluid-otp-input--${name}`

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
const slots = (
	page: Page,
	root = page.locator('[data-slot="otp-input"]').first(),
) => root.locator('[data-slot="otp-input-slot"]')
const texts = async (page: Page) =>
	(await slots(page).allTextContents()).join('|')

test.describe('OTPInput', () => {
	test('typing fills the slots in order and commits the full code; letters are ignored', async ({
		page,
	}) => {
		const done = await open(page, 'default')
		const input = page.getByRole('textbox', { name: 'Verification code' })
		await expect(slots(page)).toHaveCount(6)
		await expect(page.locator('[data-slot="otp-input-separator"]')).toHaveCount(
			1,
		)
		await input.focus()
		await page.keyboard.type('12a3')
		expect(await texts(page)).toBe('1|2|3|||')
		await expect(slots(page).nth(3)).toHaveAttribute('data-active', '')
		await page.keyboard.type('456')
		await expect(readout(page, 'complete')).toHaveText('123456')
		await page.keyboard.press('Backspace')
		expect(await texts(page)).toBe('1|2|3|4|5|')
		done()
	})

	test('a pasted code with a dash fills every slot', async ({ page }) => {
		const done = await open(page, 'default')
		const input = page.getByRole('textbox', { name: 'Verification code' })
		await input.focus()
		await page.evaluate(() => {
			const data = new DataTransfer()
			data.setData('text/plain', '123-456')
			document.activeElement!.dispatchEvent(
				new ClipboardEvent('paste', {
					clipboardData: data,
					bubbles: true,
					cancelable: true,
				}),
			)
		})
		await expect(readout(page, 'value')).toHaveText('123456')
		done()
	})

	test('an empty active slot draws a blinking caret, still under reduced motion', async ({
		page,
	}) => {
		const done = await open(page, 'default')
		await page.getByRole('textbox', { name: 'Verification code' }).focus()
		const caret = slots(page).first().locator('span')
		await expect(caret).toBeVisible()
		expect(
			await caret.evaluate((n) => getComputedStyle(n).animationName),
		).not.toBe('none')
		await page.emulateMedia({ reducedMotion: 'reduce' })
		expect(await caret.evaluate((n) => getComputedStyle(n).animationName)).toBe(
			'none',
		)
		await expect(caret).toBeVisible()
		done()
	})

	test('invalid: the input is marked and every slot rings in danger', async ({
		page,
	}) => {
		const done = await open(page, 'invalid')
		const input = page.getByRole('textbox', { name: 'Code' })
		await expect(input).toHaveAttribute('aria-invalid', 'true')
		await expect(input).toHaveAccessibleDescription('That code has expired.')
		const ring = await slots(page)
			.nth(5)
			.evaluate((n) => getComputedStyle(n).borderTopColor)
		await openStory(page, story('filled'))
		const valid = await slots(page)
			.first()
			.evaluate((n) => getComputedStyle(n).borderTopColor)
		expect(ring).not.toBe(valid)
		done()
	})

	test('disabled is dimmed and unfocusable; read-only keeps its code', async ({
		page,
	}) => {
		const done = await open(page, 'disabled')
		await expect(
			page.getByRole('textbox', { name: 'Disabled code' }),
		).toBeDisabled()
		expect(
			await page
				.locator('[data-slot="otp-input"]')
				.first()
				.evaluate((n) => getComputedStyle(n).opacity),
		).toBe('0.5')
		const readOnly = page.getByRole('textbox', { name: 'Read-only code' })
		await readOnly.focus()
		await page.keyboard.press('Backspace')
		await page.keyboard.type('1')
		await expect(readOnly).toHaveValue('654321')
		done()
	})

	test('a form submits the code; a partial one is too short; Reset clears', async ({
		page,
	}) => {
		const done = await open(page, 'form')
		const input = page.getByRole('textbox', { name: 'Sign-in code' })
		await input.focus()
		await page.keyboard.type('12')
		await page.getByRole('button', { name: 'Verify' }).click()
		await expect(readout(page, 'submitted')).toHaveText('none')
		await input.focus()
		await page.keyboard.press('End')
		await page.keyboard.type('34')
		await page.getByRole('button', { name: 'Verify' }).click()
		await expect(readout(page, 'submitted')).toHaveText('code=1234')
		await page.getByRole('button', { name: 'Reset' }).click()
		await expect(input).toHaveValue('')
		done()
	})

	test('a controller fills and clears the code', async ({ page }) => {
		const done = await open(page, 'controller')
		const input = page.getByRole('textbox', { name: 'Controlled code' })
		await page.getByRole('button', { name: 'Fill' }).click()
		await expect(input).toHaveValue('987654')
		await page.getByRole('button', { name: 'Clear' }).click()
		await expect(input).toHaveValue('')
		done()
	})

	test('composed from the layers: the same input, name and slots as the pre-bound one', async ({
		page,
	}) => {
		const done = await open(page, 'composed-from-the-layers')
		for (const [index, name] of ['Composed', 'Pre-bound'].entries()) {
			const root = page.locator('[data-slot="otp-input"]').nth(index)
			const input = page.getByRole('textbox', { name })
			await expect(slots(page, root)).toHaveCount(4)
			await input.focus()
			await page.keyboard.type('42')
			await expect(slots(page, root).nth(1)).toHaveText('2')
			await expect(slots(page, root).nth(2)).toHaveAttribute('data-active', '')
		}
		done()
	})

	test('uneven groups: one slot per character, extra counts dropped, the rest a last group', async ({
		page,
	}) => {
		const done = await open(page, 'uneven-groups')
		const roots = page.locator('[data-slot="otp-input"]')
		for (const [index, sizes] of [
			[0, [2, 4]],
			[1, [4, 2]],
		] as const) {
			const groups = roots.nth(index).locator('[data-slot="otp-input-group"]')
			await expect(groups).toHaveCount(2)
			for (const [g, count] of sizes.entries())
				await expect(
					groups.nth(g).locator('[data-slot="otp-input-slot"]'),
				).toHaveCount(count)
		}
		done()
	})

	test('unmounting leaves no OTP input alive', async ({ page }) => {
		const done = await open(page, 'default')
		await skipOnDevServer(page)
		for (let round = 0; round < 5; round++) {
			await switchStory(page, 'fluid-button--variants')
			await page.waitForFunction(
				() => !document.querySelector('[data-slot="otp-input"]'),
			)
			await switchStory(page, story('default'))
			await page.waitForFunction(
				() => !!document.querySelector('[data-slot="otp-input"]'),
			)
		}
		await switchStory(page, 'fluid-button--variants')
		await page.waitForFunction(
			() => !document.querySelector('[data-slot="otp-input"]'),
		)
		await expect
			.poll(() => detachedElements(page, '[data-slot^="otp-input"]'))
			.toBe(0)
		done()
	})
})
