import { expect, test } from '@playwright/test'

import { openStory } from './story'

test('the pile expands on focus and collapses on Escape', async ({ page }) => {
	await openStory(page, 'patterns-blocks-notification-stack--default')
	const pile = page.getByRole('button', { name: /^3 notifications\./ })
	await pile.focus()
	await expect(pile).toHaveAttribute('aria-expanded', 'true')
	await pile.press('Escape')
	await expect(pile).toHaveAttribute('aria-expanded', 'false')
})
