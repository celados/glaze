import { expect, test } from '@playwright/test'

import { openStory } from './story'

const story = 'patterns-blocks-command-palette--default'

test('the shortcut toggles the palette; the field filters, arrows move the highlight, Enter runs and closes', async ({
	page,
}) => {
	await openStory(page, story)
	const opener = page.getByRole('button', { name: 'Open command palette' })
	const dialog = page.getByRole('dialog', { name: 'Command palette' })
	await expect(dialog).toBeHidden()
	await page.keyboard.press('ControlOrMeta+j')
	await expect(dialog).toBeVisible()
	const field = dialog.getByRole('combobox', { name: 'Search commands' })
	await expect(field).toBeFocused()
	const list = dialog.getByRole('listbox', { name: 'Commands' })
	await expect(list.getByRole('option')).toHaveText([
		/Go to Home/,
		/Open profile/,
		/Settings/,
		/Create document/,
		/New project/,
	])
	await expect(list.getByRole('group')).toHaveCount(2)
	// The first command is highlighted; arrows move it.
	await expect(
		list.getByRole('option', { name: /Go to Home/ }),
	).toHaveAttribute('aria-selected', 'true')
	await page.keyboard.press('ArrowDown')
	await expect(
		list.getByRole('option', { name: /Open profile/ }),
	).toHaveAttribute('aria-selected', 'true')
	// Group names and keywords match too.
	await field.fill('actions')
	await expect(list.getByRole('option')).toHaveText([
		/Create document/,
		/New project/,
	])
	await field.fill('zzzq')
	await expect(dialog.getByText('No results found.')).toBeVisible()
	await expect(list).toBeHidden()
	await field.fill('set')
	await expect(list.getByRole('option')).toHaveText([/Settings/])
	await page.keyboard.press('Enter')
	await expect(dialog).toBeHidden()
	// The same keys close it from inside.
	await page.keyboard.press('ControlOrMeta+j')
	await expect(dialog).toBeVisible()
	await page.keyboard.press('ControlOrMeta+j')
	await expect(dialog).toBeHidden()
	await expect(opener).toBeVisible()
})

test('Escape clears the search, then closes and returns focus; the backdrop closes it', async ({
	page,
}) => {
	await openStory(page, story)
	const opener = page.getByRole('button', { name: 'Open command palette' })
	const dialog = page.getByRole('dialog', { name: 'Command palette' })
	await opener.click()
	await expect(dialog).toBeVisible()
	const field = dialog.getByRole('combobox', { name: 'Search commands' })
	await field.fill('home')
	await page.keyboard.press('Escape')
	await expect(field).toHaveValue('')
	await expect(dialog).toBeVisible()
	await page.keyboard.press('Escape')
	await expect(dialog).toBeHidden()
	await expect(opener).toBeFocused()
	await opener.click()
	await expect(dialog).toBeVisible()
	await page.mouse.click(20, 700)
	await expect(dialog).toBeHidden()
	// A click on a command runs it and closes the palette.
	await opener.click()
	await dialog.getByRole('option', { name: /New project/ }).click()
	await expect(dialog).toBeHidden()
})
