import { expect, test } from '@playwright/test'

import { openStory } from './story'

test('a failed send offers a retry; the next send succeeds and returns focus', async ({
	page,
}) => {
	await openStory(page, 'patterns-blocks-feedback-widget--default')
	const trigger = page.getByRole('button', { name: 'Help us improve' })
	await trigger.click()
	const message = page.getByRole('textbox', {
		name: 'Share an idea or report a bug',
	})
	await expect(message).toBeFocused()
	await message.fill('The Solid block is useful.')
	await page.getByRole('button', { name: 'Submit', exact: true }).click()
	await expect(page.getByText('Something went wrong')).toBeVisible()
	const retry = page.getByRole('button', { name: 'Try again' })
	await expect(retry).toBeFocused()
	await retry.click()
	await trigger.click()
	await expect(message).toBeFocused()
	await message.fill('Second attempt.')
	await page.getByRole('button', { name: 'Submit', exact: true }).click()
	await expect(page.getByText('Thanks!', { exact: true })).toBeVisible()
	await expect(trigger).toBeFocused({ timeout: 5000 })
})

test('Escape closes the panel and returns focus; it stays open while sending', async ({
	page,
}) => {
	await openStory(page, 'patterns-blocks-feedback-widget--default')
	const trigger = page.getByRole('button', { name: 'Help us improve' })
	const panel = page.getByRole('dialog', { name: 'Help us improve' })
	await trigger.click()
	await expect(panel).toBeVisible()
	await page.keyboard.press('Escape')
	await expect(panel).toBeHidden()
	await expect(trigger).toBeFocused()
	await trigger.click()
	const message = page.getByRole('textbox', {
		name: 'Share an idea or report a bug',
	})
	await message.fill('Hold on.')
	await page.getByRole('button', { name: 'Submit', exact: true }).click()
	// Sending: neither Escape nor an outside press closes it.
	await page.keyboard.press('Escape')
	await page.mouse.click(10, 10)
	await expect(panel).toBeVisible()
	await expect(page.getByText('Something went wrong')).toBeVisible()
	await page.keyboard.press('Escape')
	await expect(panel).toBeHidden()
})
