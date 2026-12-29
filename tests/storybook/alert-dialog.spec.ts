import { expect, test } from '@playwright/test'

import { waitGone, waitSettled } from './popup-frames'
import { collectErrors, openStory } from './story'

// The AlertDialog on UI SDK (docs/ui-sdk-migration/components/alert-dialog.md):
// what a user and assistive technology observe. Keyboard scenarios as data are
// in tests/conformance/alert-dialog.contract.ts.

const content = '[data-slot="alert-dialog-content"]'

test('an alertdialog: Cancel takes focus, an outside press is ignored, the answer is reported', async ({
	page,
}) => {
	const errors = collectErrors(page)
	await openStory(page, 'fluid-alert-dialog--basic')
	const trigger = page.getByRole('button', { name: 'Delete project' })
	await trigger.click()
	const dialog = page.getByRole('alertdialog', { name: 'Delete this project?' })
	await expect(dialog).toBeVisible()
	await expect(dialog).toHaveAttribute('aria-modal', 'true')
	await expect(dialog).toHaveAccessibleDescription(
		'This deletes the project, its files and its history for everyone.',
	)
	await expect(dialog.getByRole('button', { name: 'Cancel' })).toBeFocused()
	await waitSettled(page, content)
	await page.mouse.click(20, 780)
	await expect(dialog).toBeVisible()
	await page.keyboard.press('Tab')
	await expect(dialog.getByRole('button', { name: 'Delete' })).toBeFocused()
	await page.keyboard.press('Tab')
	await expect(dialog.getByRole('button', { name: 'Cancel' })).toBeFocused()
	await dialog.getByRole('button', { name: 'Delete' }).click()
	await expect(dialog).toBeHidden()
	await expect(page.locator('[data-readout="answer"]')).toHaveText('confirm')
	await expect(trigger).toBeFocused()

	await trigger.click()
	await page.keyboard.press('Escape')
	await expect(dialog).toBeHidden()
	await expect(page.locator('[data-readout="answer"]')).toHaveText('escape-key')
	expect(errors).toEqual([])
})

test("the panel is Dialog's: centered, 400px, over the scrim", async ({
	page,
}) => {
	await openStory(page, 'fluid-alert-dialog--basic')
	await page.getByRole('button', { name: 'Delete project' }).click()
	await waitSettled(page, content)
	const box = await page
		.locator(content)
		.evaluate((node) => node.getBoundingClientRect().toJSON() as DOMRect)
	expect(box.width).toBe(400)
	const scrim = await page
		.locator('[data-slot="alert-dialog-backdrop"]')
		.evaluate((node) => node.getBoundingClientRect().toJSON() as DOMRect)
	expect(scrim.width).toBe(page.viewportSize()!.width)
})

test('Pending: the answer stays pending and the dialog open until its action settles', async ({
	page,
}) => {
	await openStory(page, 'fluid-alert-dialog--pending')
	await page.getByRole('button', { name: 'Delete file' }).click()
	const dialog = page.getByRole('alertdialog', { name: 'Delete this file?' })
	const del = dialog.getByRole('button', { name: 'Delete' })
	await del.click()
	await expect(del).toHaveAttribute('aria-busy', 'true')
	await expect(del).toHaveAttribute('data-pending', '')
	await page.keyboard.press('Escape')
	await expect(dialog).toBeVisible()
	await page.getByTestId('release').dispatchEvent('click')
	await expect(dialog).toBeHidden()
})

test('Confirm: one alert dialog asks for each row; confirm() resolves true or false', async ({
	page,
}) => {
	await openStory(page, 'fluid-alert-dialog--confirm')
	await page.getByRole('button', { name: 'Archive Globex' }).click()
	const dialog = page.getByRole('alertdialog', { name: 'Archive Globex?' })
	await dialog.getByRole('button', { name: 'Archive' }).click()
	await expect(page.locator('[data-readout="log"]')).toHaveText(
		'Globex: archived',
	)
	await waitGone(page, content)
	await page.getByRole('button', { name: 'Archive Acme' }).click()
	await page
		.getByRole('alertdialog', { name: 'Archive Acme?' })
		.getByRole('button', { name: 'Cancel' })
		.click()
	await expect(page.locator('[data-readout="log"]')).toHaveText('Acme: kept')
})

test('composed from the layers: the same role, name, focus and answers as the pre-bound alert dialog', async ({
	page,
}) => {
	const errors = collectErrors(page)
	await openStory(page, 'fluid-alert-dialog--composed-from-the-layers')
	for (const name of ['Composed', 'Pre-bound']) {
		const trigger = page.getByRole('button', { name, exact: true })
		await trigger.click()
		const dialog = page.getByRole('alertdialog', { name: `Remove ${name}?` })
		await expect(dialog).toBeVisible()
		await expect(dialog).toHaveAccessibleDescription('It leaves the list.')
		await expect(dialog.getByRole('button', { name: 'Cancel' })).toBeFocused()
		await waitSettled(page, content)
		expect(
			await page.locator(content).evaluate((node) => node.clientWidth),
		).toBe(400)
		await page.keyboard.press('Escape')
		await expect(dialog).toBeHidden()
		await expect(trigger).toBeFocused()
		await waitGone(page, content)
	}
	expect(errors).toEqual([])
})
