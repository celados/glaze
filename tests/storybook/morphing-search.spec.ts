import { expect, test } from '@playwright/test'

import { openStory } from './story'

const story = 'patterns-blocks-morphing-search--default'

test('the field grows into a search: typing filters, arrows move the highlight, Enter runs and closes', async ({
	page,
}) => {
	await openStory(page, story)
	const [field, iconOnly] = await page
		.getByRole('button', { name: 'Find components' })
		.all()
	await field!.click()
	const dialog = page.getByRole('dialog', { name: 'Search' })
	await expect(dialog).toBeVisible()
	const input = dialog.getByRole('combobox', { name: 'Find components' })
	await expect(input).toBeFocused()
	const results = dialog.getByRole('listbox', { name: 'Search results' })
	await expect(results.getByRole('option')).toHaveCount(5)
	await expect(
		results.getByRole('option', { name: /Project Folder/ }),
	).toHaveAttribute('aria-selected', 'true')
	await page.keyboard.press('ArrowDown')
	await expect(
		results.getByRole('option', { name: /Motion components/ }),
	).toHaveAttribute('aria-selected', 'true')
	// Titles, descriptions and keywords match.
	await input.fill('documentation')
	await expect(results.getByRole('option')).toHaveText([
		/Installation guide/,
		/Design tokens/,
	])
	await input.fill('shadcn')
	await expect(results.getByRole('option')).toHaveText([/Installation guide/])
	await input.fill('zzzq')
	await expect(dialog.getByText('No results found.')).toBeVisible()
	await input.fill('token')
	await page.keyboard.press('Enter')
	await expect(dialog).toBeHidden()
	await expect(field!).toBeFocused()
	// The glass springs back into the field, then hides behind it.
	const shell = field!.locator('xpath=preceding-sibling::div[1]')
	await expect.poll(async () => (await shell.boundingBox())?.height).toBe(48)
	await expect(shell).toHaveCSS('opacity', '0')
	// The icon-only search opens the same panel, empty search again.
	await iconOnly!.click()
	await expect(dialog).toBeVisible()
	await expect(input).toHaveValue('')
	await page.mouse.click(20, 20)
	await expect(dialog).toBeHidden()
})

test('a bare F opens it outside a text field; Escape clears the search, then closes', async ({
	page,
}) => {
	await openStory(page, story)
	const dialog = page.getByRole('dialog', { name: 'Search' })
	await page.locator('body').click({ position: { x: 5, y: 5 } })
	await page.keyboard.press('f')
	await expect(dialog).toBeVisible()
	const input = dialog.getByRole('combobox', { name: 'Find components' })
	// In the field, F is a letter.
	await page.keyboard.type('f')
	await expect(input).toHaveValue('f')
	await expect(dialog).toBeVisible()
	await page.keyboard.press('Escape')
	await expect(input).toHaveValue('')
	await page.keyboard.press('Escape')
	await expect(dialog).toBeHidden()
})
