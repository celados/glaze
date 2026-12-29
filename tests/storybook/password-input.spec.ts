import type { Page } from '@playwright/test'

import { expect, test } from '@playwright/test'

import { collectFindings, type Finding } from '../diagnostics/sweep'
import { detachedElements, skipOnDevServer } from './leaks'
import { collectErrors, openStory, switchStory } from './story'

// Password Input on UI SDK (docs/ui-sdk-migration/components/password-input.md):
// the box, the eye, forms and Glaze's layering. Keyboard, focus and ARIA are
// the conformance contract (tests/conformance/password-input.contract.ts).

const story = (name: string) => `fluid-password-input--${name}`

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
/** The eye the toggle draws: `eye` while hidden, `eye-off` while shown. */
const glyph = (page: Page, nth = 0) =>
	page
		.locator('[data-slot="password-input-toggle"] svg')
		.nth(nth)
		.evaluate((svg) =>
			svg.querySelector('path[d^="m2 2"], path[d^="M10.733"]')
				? 'eye-off'
				: 'eye',
		)

test.describe('PasswordInput', () => {
	test('a press on the eye shows the password, keeps the value, the caret and the name', async ({
		page,
	}) => {
		const done = await open(page, 'default')
		const field = page.getByLabel('Password', { exact: true })
		await field.fill('hunter22')
		const toggle = page.getByRole('button', { name: 'Show password' })
		expect(await glyph(page)).toBe('eye')
		await toggle.click()
		await expect(field).toHaveAttribute('type', 'text')
		await expect(field).toHaveValue('hunter22')
		await expect(field).toBeFocused()
		await expect(toggle).toHaveAttribute('aria-pressed', 'true')
		await expect(
			page.getByRole('button', { name: 'Show password' }),
		).toHaveCount(1)
		expect(await glyph(page)).toBe('eye-off')
		await expect(readout(page, 'visible')).toHaveText('shown toggle-press')
		await toggle.click()
		await expect(field).toHaveAttribute('type', 'password')
		done()
	})

	test('a press on the box outside the field focuses it', async ({ page }) => {
		const done = await open(page, 'default')
		const box = (await page
			.locator('[data-slot="password-input"]')
			.boundingBox())!
		await page.mouse.click(box.x + 4, box.y + box.height / 2)
		await expect(page.getByLabel('Password', { exact: true })).toBeFocused()
		done()
	})

	test('a form submits the password, hides it on submit; required blocks; Reset clears', async ({
		page,
	}) => {
		const done = await open(page, 'form')
		const submit = page.getByRole('button', { name: 'Sign in' })
		await submit.click()
		await expect(readout(page, 'submitted')).toHaveText('none')
		await expect(page.getByText('Enter your password.')).toBeVisible()
		const field = page.getByLabel('Password', { exact: true })
		await field.fill('s3cret!')
		await page.getByRole('button', { name: 'Show password' }).click()
		await expect(field).toHaveAttribute('type', 'text')
		await submit.click()
		await expect(readout(page, 'submitted')).toHaveText('password=s3cret!')
		await expect(field).toHaveAttribute('type', 'password')
		await page.getByRole('button', { name: 'Reset' }).click()
		await expect(field).toHaveValue('')
		done()
	})

	test('a label action sits on the label row, outside the name, before the field', async ({
		page,
	}) => {
		const done = await open(page, 'form')
		const link = page.getByRole('link', { name: 'Forgot password?' })
		await expect(page.locator('input[type="password"]')).toHaveAccessibleName(
			'Password',
		)
		await link.focus()
		await page.keyboard.press('Tab')
		await expect(page.locator('input[type="password"]')).toBeFocused()
		done()
	})

	test('a hidden label keeps the name and the action', async ({ page }) => {
		const done = await open(page, 'hidden-label')
		await expect(page.locator('input[type="password"]')).toHaveAccessibleName(
			'Password',
		)
		await expect(
			page.getByRole('link', { name: 'Forgot password?' }),
		).toBeVisible()
		await expect(
			page.getByText('Password', { exact: true }),
		).not.toBeInViewport()
		done()
	})

	test('invalid: the field is marked and described by the error', async ({
		page,
	}) => {
		const done = await open(page, 'invalid')
		const field = page.getByLabel('Password', { exact: true })
		await expect(field).toHaveAttribute('aria-invalid', 'true')
		await expect(field).toHaveAccessibleDescription(
			'That password is too short.',
		)
		done()
	})

	test('disabled keeps the value and the toggle inert; read-only still shows', async ({
		page,
	}) => {
		const done = await open(page, 'disabled')
		const disabled = page.getByLabel('Disabled', { exact: true })
		await expect(disabled).toBeDisabled()
		await expect(disabled).toHaveValue('secret')
		await expect(
			page.getByRole('button', { name: 'Show password' }),
		).toBeDisabled()
		expect(
			await page
				.locator('[data-slot="password-input"]')
				.first()
				.evaluate((n) => getComputedStyle(n).opacity),
		).toBe('0.5')
		await page.getByRole('button', { name: 'Show read-only password' }).click()
		await expect(page.getByLabel('Read-only', { exact: true })).toHaveAttribute(
			'type',
			'text',
		)
		done()
	})

	test('a controller shows and fills the password from outside', async ({
		page,
	}) => {
		const done = await open(page, 'controller')
		const field = page.getByLabel('API key', { exact: true })
		await page.getByRole('button', { name: 'Generate' }).click()
		await expect(readout(page, 'value')).toHaveText('generated-Pa55')
		await page.getByRole('button', { name: 'Toggle visibility' }).click()
		await expect(field).toHaveAttribute('type', 'text')
		done()
	})

	test('composed from the layers: the same roles, names and toggle as the pre-bound input', async ({
		page,
	}) => {
		const done = await open(page, 'composed-from-the-layers')
		for (const [index, name] of ['Composed', 'Pre-bound'].entries()) {
			const field = page.getByLabel(name, { exact: true })
			await expect(field).toHaveAttribute('type', 'password')
			const toggle = page
				.getByRole('button', { name: 'Show password' })
				.nth(index)
			await toggle.click()
			await expect(field).toHaveAttribute('type', 'text')
			await expect(toggle).toHaveAttribute('aria-pressed', 'true')
			expect(await glyph(page, index)).toBe('eye-off')
		}
		done()
	})

	test('unmounting leaves no password input alive', async ({ page }) => {
		const done = await open(page, 'default')
		await skipOnDevServer(page)
		// From the keyboard, so focus stays on the toggle: unmounting the input
		// while its field has focus throws in UI SDK (vercel-labs/ui#576).
		await page.getByRole('button', { name: 'Show password' }).focus()
		await page.keyboard.press('Space')
		for (let round = 0; round < 5; round++) {
			await switchStory(page, 'fluid-button--variants')
			await page.waitForFunction(
				() => !document.querySelector('[data-slot="password-input"]'),
			)
			await switchStory(page, story('default'))
			await page.waitForFunction(
				() => !!document.querySelector('[data-slot="password-input"]'),
			)
		}
		await switchStory(page, 'fluid-button--variants')
		await page.waitForFunction(
			() => !document.querySelector('[data-slot="password-input"]'),
		)
		await expect
			.poll(() => detachedElements(page, '[data-slot^="password-input"]'))
			.toBe(0)
		done()
	})
})
