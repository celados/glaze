import { expect, test } from '@playwright/test'

import { openStory } from './story'

test('the amount sanitizes input, validates against the balance and fills the order', async ({
	page,
}) => {
	await openStory(page, 'patterns-blocks-prediction-market--default')
	const amount = page.getByRole('textbox', { name: 'Amount', exact: true })
	await amount.fill('1x2.345')
	await expect(amount).toHaveValue('12.34')
	// An accepted edit in the middle keeps the caret where the user typed.
	await amount.evaluate((node: HTMLInputElement) =>
		node.setSelectionRange(1, 1),
	)
	await page.keyboard.type('9')
	await expect(amount).toHaveValue('192.34')
	expect(
		await amount.evaluate((node: HTMLInputElement) => node.selectionStart),
	).toBe(2)
	await amount.fill('12.34')
	await page.getByRole('button', { name: 'Trade', exact: true }).click()
	await expect(page.getByRole('button', { name: 'Trade filled' })).toBeVisible()
	await amount.fill('9000')
	await expect(
		page.getByRole('button', { name: /Insufficient balance/ }),
	).toBeVisible()
})
