import { expect, test } from '@playwright/test'

import { collectErrors, openStory } from './story'

// On desktop the trigger and the bare-key shortcut ("[" for a left sidebar)
// collapse the sidebar off the page and bring it back, and the trigger keeps
// focus.
const desktop = { width: 1280, height: 800 }
const story = 'patterns-blocks-sidebar--inset-breakpoint'

test('the trigger and the shortcut collapse and expand the sidebar', async ({
	page,
}) => {
	const errors = collectErrors(page)
	await page.setViewportSize(desktop)
	await openStory(page, story, {}, { mobileBreakpoint: '768' })
	const row = page.getByRole('button', { name: 'Library' })
	const trigger = page.getByRole('button', { name: 'Toggle Sidebar' })
	await expect(row).toBeInViewport()

	await trigger.click()
	await expect(row).not.toBeInViewport()
	await expect(trigger).toBeFocused()

	// Keyboard on the focused trigger.
	await page.keyboard.press('Enter')
	await expect(row).toBeInViewport()

	// The shortcut, from the page.
	await page.getByTestId('page').click()
	await page.keyboard.press('[')
	await expect(row).not.toBeInViewport()
	await page.keyboard.press('[')
	await expect(row).toBeInViewport()
	expect(errors).toEqual([])
})

test('the right sidebar answers "]"', async ({ page }) => {
	await page.setViewportSize(desktop)
	await openStory(page, story, {}, { mobileBreakpoint: '768', side: 'right' })
	const row = page.getByRole('button', { name: 'Library' })
	await page.getByTestId('page').click()
	await page.keyboard.press('[')
	await page.keyboard.press(']')
	await expect(row).not.toBeInViewport()
})

// Collapsed off the edge, the rows leave the tab order: Tab around the trigger
// never lands in the hidden panel.
test('a collapsed sidebar takes no focus', async ({ page }) => {
	await page.setViewportSize(desktop)
	await openStory(page, story, {}, { mobileBreakpoint: '768' })
	const row = page.getByRole('button', { name: 'Library' })
	const trigger = page.getByRole('button', { name: 'Toggle Sidebar' })
	await trigger.click()
	await expect(row).not.toBeInViewport()
	await page.keyboard.press('Shift+Tab')
	await expect(row).not.toBeFocused()
	await expect
		.poll(() =>
			page.evaluate(() => {
				const el = document.activeElement
				if (!el || el === document.body) return true
				const rect = el.getBoundingClientRect()
				return rect.right > 0 && rect.left < innerWidth
			}),
		)
		.toBe(true)
})
