import { expect, test } from '@playwright/test'

import { openStory } from './story'

const story = 'patterns-blocks-project-folder--default'

test('the folder opens its files in a dialog; the close button and Escape return focus to it', async ({
	page,
}) => {
	await openStory(page, story)
	const folder = page.getByRole('button', { name: 'Open Brand direction' })
	await expect(folder).toHaveAttribute('aria-haspopup', 'dialog')
	await folder.click()
	const dialog = page.getByRole('dialog', { name: 'Brand direction' })
	await expect(dialog).toBeVisible()
	await expect(dialog.getByText('5 files')).toBeVisible()
	// The five files landed in the grid, and the flight layer is gone.
	await expect(dialog.getByText(/^[A-E]$/)).toHaveCount(5)
	await expect(page.locator('body > [popover="manual"]')).toHaveCount(0)
	await dialog.getByRole('button', { name: 'Close Brand direction' }).click()
	await expect(dialog).toBeHidden()
	await expect(folder).toBeFocused()
	// The files fly back into the folder.
	await expect(folder.getByText(/^[A-E]$/)).toHaveCount(5)
	await expect(page.locator('body > [popover="manual"]')).toHaveCount(0)
	await page.keyboard.press('Enter')
	await expect(dialog).toBeVisible()
	await page.keyboard.press('Escape')
	await expect(dialog).toBeHidden()
	await expect(folder).toBeFocused()
})
