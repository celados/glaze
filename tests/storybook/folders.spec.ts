import { expect, test } from '@playwright/test'

import { openStory } from './story'

test('the card folder masks details and opens', async ({ page }) => {
	await openStory(page, 'patterns-blocks-card-folder--default')
	await page
		.getByRole('button', { name: 'Show card details', exact: true })
		.click()
	await expect(
		page.getByRole('button', { name: 'Hide card details', exact: true }),
	).toBeVisible()
	const card = page.getByRole('button', {
		name: /(?:Open|Close) Saurabh Chauhan, card ending/,
	})
	await card.click()
	await expect(card).toHaveAttribute('aria-expanded', 'true')
})
