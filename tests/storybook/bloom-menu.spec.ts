import { expect, test } from '@playwright/test'

import { openStory, settle } from './story'

const story = 'patterns-blocks-bloom-menu--default'

test('the Create pill blooms into a menu of six actions and closes on Escape', async ({
	page,
}) => {
	await openStory(page, story)
	const trigger = page.getByRole('button', { name: 'Create', exact: true })
	await expect(trigger).toHaveAttribute('aria-expanded', 'false')
	await trigger.press('Enter')
	const menu = page.getByRole('menu', { name: 'Create', exact: true })
	await expect(menu).toBeVisible()
	await expect(menu.getByRole('menuitem')).toHaveText([
		'Doc',
		'Board',
		'Table',
		'Folder',
		'Reminder',
		'Link',
	])
	await expect(menu.getByRole('menuitem', { name: 'Doc' })).toBeFocused()
	await page.keyboard.press('ArrowDown')
	await expect(menu.getByRole('menuitem', { name: 'Board' })).toBeFocused()
	// The list wraps.
	await page.keyboard.press('ArrowUp')
	await page.keyboard.press('ArrowUp')
	await expect(menu.getByRole('menuitem', { name: 'Link' })).toBeFocused()
	await page.keyboard.press('Escape')
	await expect(menu).toBeHidden()
	await expect(trigger).toBeFocused()
	await expect(trigger).toHaveAttribute('aria-expanded', 'false')
})

test('choosing an action, the close button and an outside press all close it', async ({
	page,
}) => {
	await openStory(page, story)
	const trigger = page.getByRole('button', { name: 'Create', exact: true })
	const menu = page.getByRole('menu', { name: 'Create', exact: true })
	await trigger.click()
	await menu.getByRole('menuitem', { name: 'Table' }).click()
	await expect(menu).toBeHidden()

	await trigger.click()
	await expect(menu).toBeVisible()
	await menu.getByRole('button', { name: 'Close menu' }).click()
	await expect(menu).toBeHidden()

	await trigger.click()
	await expect(menu).toBeVisible()
	await page.mouse.click(10, 10)
	await expect(menu).toBeHidden()
})

test('the shell springs back to the pill after closing', async ({ page }) => {
	await openStory(page, story)
	const trigger = page.getByRole('button', { name: 'Create', exact: true })
	const menu = page.getByRole('menu', { name: 'Create', exact: true })
	// The trigger fades to `visibility: hidden` once open, so `includeHidden`
	// keeps the shell locator resolving while the bloom runs and settles.
	const shell = page
		.getByRole('button', { name: 'Create', exact: true, includeHidden: true })
		.locator('xpath=..')
	await trigger.click()
	await expect(menu).toBeVisible()
	await settle(shell)
	expect(Math.round((await shell.boundingBox())!.width)).toBe(420)
	await page.keyboard.press('Escape')
	await expect(menu).toBeHidden()
	await settle(shell)
	const box = (await shell.boundingBox())!
	expect([Math.round(box.width), Math.round(box.height)]).toEqual([144, 44])
	await expect(trigger).toBeVisible()
})
