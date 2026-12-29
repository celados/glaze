import { expect, test } from '@playwright/test'

import { openStory } from './story'

test('the dock navigates with one tab stop and can collapse the selected panel', async ({
	page,
}) => {
	await openStory(page, 'patterns-blocks-expandable-tabs--default')
	const list = page.getByRole('tablist', { name: 'Navigation tabs' })
	const launch = list.getByRole('tab', { name: 'Launch' })
	const inbox = list.getByRole('tab', { name: 'Inbox' })
	const panel = page.getByRole('tabpanel', { name: 'Inbox' })

	await expect(list.locator('[tabindex="0"]')).toHaveCount(1)
	await expect(page.getByRole('tabpanel')).toHaveCount(0)
	await launch.focus()
	await page.keyboard.press('ArrowRight')
	await expect(inbox).toBeFocused()
	await expect(inbox).toHaveAttribute('aria-selected', 'false')
	await page.keyboard.press('Enter')
	await expect(panel).toBeVisible()
	await expect(panel.getByText('Client Feedback')).toBeVisible()
	await page.keyboard.press('Escape')
	await expect(panel).toBeHidden()
	await expect(inbox).toBeFocused()

	await inbox.click()
	await expect(panel).toBeVisible()
	await inbox.click()
	await expect(panel).toBeHidden()
	await inbox.click()
	await expect(panel).toBeVisible()
	await page.mouse.click(5, 5)
	await expect(panel).toBeHidden()
})
