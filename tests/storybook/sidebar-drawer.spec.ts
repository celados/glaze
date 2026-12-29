import { expect, test, type Page } from '@playwright/test'

import { collectErrors, openStory } from './story'

// Below `mobileBreakpoint` the sidebar is a drawer. A leaf pick (a row that
// navigates) closes it; a row that only opens its sub-tree (`aria-expanded`)
// keeps it open. A leaf whose click handler prevents the default (a
// client-side router's link) still closes it. Whichever way it closes, focus
// returns to the trigger.
const phone = { width: 390, height: 844 }
const story = 'patterns-blocks-sidebar--inset-breakpoint'

async function openDrawer(page: Page) {
	await page.setViewportSize(phone)
	await openStory(page, story, {}, { mobileBreakpoint: '768' })
	const trigger = page.getByRole('button', { name: 'Toggle Sidebar' })
	await trigger.click()
	const drawer = page.getByRole('dialog')
	await expect(drawer).toBeVisible()
	return { trigger, drawer }
}

test('a leaf pick closes the drawer', async ({ page }) => {
	const errors = collectErrors(page)
	const { trigger, drawer } = await openDrawer(page)
	await drawer.getByRole('button', { name: 'Inbox' }).click()
	await expect(drawer).toBeHidden()
	await expect(page.getByTestId('page')).toHaveText('inbox')
	await expect(trigger).toBeFocused()
	expect(errors).toEqual([])
})

test('a sub-menu toggle keeps the drawer open; its leaf closes it', async ({
	page,
}) => {
	const errors = collectErrors(page)
	const { trigger, drawer } = await openDrawer(page)
	const projects = drawer.getByRole('button', { name: 'Projects' })
	await projects.click()
	await expect(projects).toHaveAttribute('aria-expanded', 'true')
	const design = drawer.getByRole('link', { name: 'Design system' })
	await expect(design).toBeVisible()
	await expect(drawer).toBeVisible()

	await design.click()
	await expect(drawer).toBeHidden()
	await expect(page.getByTestId('page')).toHaveText('Design system')
	await expect(trigger).toBeFocused()
	expect(errors).toEqual([])
})

test('Escape closes the drawer and focus returns to the trigger', async ({
	page,
}) => {
	const errors = collectErrors(page)
	const { trigger, drawer } = await openDrawer(page)
	await page.keyboard.press('Escape')
	await expect(drawer).toBeHidden()
	await expect(trigger).toBeFocused()
	expect(errors).toEqual([])
})

// Opened without the trigger ever taking focus (the shortcut from the page, a
// tap), the drawer still sends focus back to the trigger, not to the body.
test('opened by the shortcut, the drawer returns focus to the trigger', async ({
	page,
}) => {
	const errors = collectErrors(page)
	await page.setViewportSize(phone)
	await openStory(page, story, {}, { mobileBreakpoint: '768' })
	const trigger = page.getByRole('button', { name: 'Toggle Sidebar' })
	await page.locator('body').focus()
	await page.keyboard.press('[')
	const drawer = page.getByRole('dialog')
	await expect(drawer).toBeVisible()
	await page.keyboard.press('Escape')
	await expect(drawer).toBeHidden()
	await expect(trigger).toBeFocused()
	expect(errors).toEqual([])
})

test.describe('on a touch screen', () => {
	test.use({ hasTouch: true })
	test('a tapped leaf closes the drawer and focus returns to the trigger', async ({
		page,
	}) => {
		const errors = collectErrors(page)
		await page.setViewportSize(phone)
		await openStory(page, story, {}, { mobileBreakpoint: '768' })
		const trigger = page.getByRole('button', { name: 'Toggle Sidebar' })
		await trigger.tap()
		const drawer = page.getByRole('dialog')
		await expect(drawer).toBeVisible()
		await drawer.getByRole('button', { name: 'Inbox' }).tap()
		await expect(drawer).toBeHidden()
		await expect(trigger).toBeFocused()
		expect(errors).toEqual([])
	})
})

test('crossing the breakpoint leaves the drawer closed', async ({ page }) => {
	const errors = collectErrors(page)
	const { drawer } = await openDrawer(page)
	await page.setViewportSize({ width: 1280, height: 844 })
	await expect(drawer).toBeHidden()
	await page.setViewportSize(phone)
	await page.waitForTimeout(400)
	await expect(drawer).toBeHidden()
	expect(errors).toEqual([])
})
