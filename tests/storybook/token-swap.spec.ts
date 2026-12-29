import { expect, test } from '@playwright/test'

import { openStory } from './story'

test('the token picker searches and returns focus to its trigger', async ({
	page,
}) => {
	await openStory(page, 'patterns-blocks-token-swap--default')
	const trigger = page.getByRole('button', {
		name: 'Select from token: ETH',
		exact: true,
	})
	await trigger.click()
	const dialog = page.getByRole('dialog', {
		name: 'Select from token',
		exact: true,
	})
	await expect(dialog).toBeVisible()
	await dialog
		.getByRole('textbox', { name: 'Search name or paste address', exact: true })
		.fill('solana')
	await expect(dialog.getByRole('button', { name: /Solana SOL/ })).toBeVisible()
	await page.keyboard.press('Escape')
	await expect(dialog).toBeHidden()
	await expect(trigger).toBeFocused()
})

test('a closing picker lets the other trigger open immediately', async ({
	page,
}) => {
	await openStory(page, 'patterns-blocks-token-swap--default')
	const from = page.getByRole('button', { name: /^Select from token:/ })
	const to = page.getByRole('button', { name: /^Select to token:/ })
	const target = (await to.boundingBox())!
	await from.click()
	const picker = page.getByRole('dialog')
	await expect(picker.getByRole('textbox')).toBeFocused()
	await page.keyboard.press('Escape')
	await page.mouse.click(
		target.x + target.width / 2,
		target.y + target.height / 2,
	)
	await expect(picker).toHaveAccessibleName('Select to token')
	await expect(picker.getByRole('textbox')).toBeFocused()
	await picker.getByRole('button', { name: 'Close', exact: true }).click()
	await expect(picker).toBeHidden()
	await expect(to).toBeFocused()
})
