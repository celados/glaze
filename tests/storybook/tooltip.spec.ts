import { expect, test } from '@playwright/test'

import { waitSettled } from './popup-frames'
import { collectErrors, openStory } from './story'

// The Tooltip on UI SDK (docs/ui-sdk-migration/components/tooltip.md): what a
// user and assistive technology observe. Keyboard scenarios as data are in
// tests/conformance/tooltip.contract.ts.

const content = '[data-slot="tooltip-content"]'

test('an icon button is named by its tooltip; hover opens it above after the delay, leaving closes it', async ({
	page,
}) => {
	const errors = collectErrors(page)
	await openStory(page, 'fluid-tooltip--basic')
	const button = page.getByRole('button', { name: 'Add to library' })
	await expect(button).toBeVisible()
	await button.hover()
	const tip = page.getByRole('tooltip')
	await expect(tip).toBeVisible()
	await expect(tip).toHaveAttribute('data-side', 'top')
	await expect(button).not.toBeFocused()
	await page.mouse.move(900, 700)
	// Closed, the label stays in the page, hidden, so it keeps naming the button.
	await expect(tip).toBeHidden()
	await expect(page.locator(content)).toHaveCount(1)
	await expect(button).toBeVisible()
	expect(errors).toEqual([])
})

test('the label is the inverted caption, fading in on the fast spring', async ({
	page,
}) => {
	await openStory(page, 'fluid-tooltip--description')
	await page.getByRole('button', { name: 'Share' }).hover()
	await waitSettled(page, content)
	const style = await page.locator(content).evaluate((node) => {
		const s = getComputedStyle(node)
		return [s.fontSize, s.transitionDuration, s.backgroundColor !== s.color]
	})
	expect(style).toEqual(['12px', '0.1s', true])
})

test('a named button is described by its tooltip; keyboard focus opens it, Escape closes it and keeps focus', async ({
	page,
}) => {
	await openStory(page, 'fluid-tooltip--description')
	await page.keyboard.press('Tab')
	const button = page.getByRole('button', { name: 'Share' })
	await expect(button).toBeFocused()
	await expect(page.getByRole('tooltip')).toBeVisible()
	await expect(button).toHaveAccessibleDescription(
		'Anyone with the link can view',
	)
	await page.keyboard.press('Escape')
	await expect(page.getByRole('tooltip')).toBeHidden()
	await expect(button).toBeFocused()
})

test('Shortcut: a keycap follows the text; the trigger announces its keys', async ({
	page,
}) => {
	await openStory(page, 'fluid-tooltip--shortcut')
	const button = page.getByRole('button', { name: 'Save' })
	await expect(button).toHaveAttribute('aria-keyshortcuts', /S$/)
	await button.hover()
	const cap = page.locator(content).locator('[data-slot="tooltip-shortcut"]')
	await expect(cap).toBeVisible()
	// One cap per key (FF's KeyCaps in the inverted tone).
	await expect(cap.locator('> kbd')).toHaveCount(2)
	await expect(cap.locator('> kbd').last()).toHaveText('S')
	await expect(button).toHaveAccessibleDescription('Save the draft')
})

test('Group: after the first, the next tooltip opens at once with no enter, one at a time', async ({
	page,
}) => {
	await openStory(page, 'fluid-tooltip--group')
	await page.getByRole('button', { name: 'Edit' }).hover()
	await expect(page.getByRole('tooltip')).toHaveText('Edit')
	await page.getByRole('button', { name: 'Duplicate' }).hover()
	const tip = page.locator(content).filter({ hasText: 'Duplicate' })
	await expect(tip).toHaveAttribute('data-instant', '')
	expect(
		await tip.evaluate((node) => getComputedStyle(node).transitionDuration),
	).toBe('0s')
	await expect(page.getByRole('tooltip')).toHaveCount(1)
})

test('DisabledButton: an aria-disabled button shows why on hover and ignores presses', async ({
	page,
}) => {
	await openStory(page, 'fluid-tooltip--disabled-button')
	const button = page.getByRole('button', { name: 'Publish' })
	await button.hover()
	await expect(page.getByRole('tooltip')).toHaveText('Add a title first')
	// Playwright waits for an aria-disabled element to enable; a user can press.
	await button.click({ force: true })
	await expect(page.locator('[data-readout="presses"]')).toHaveText('0')
})

test('Sides: each side places the label there', async ({ page }) => {
	for (const side of ['right', 'bottom', 'left'] as const) {
		await openStory(page, 'fluid-tooltip--sides', {}, { side })
		await expect(page.locator(content)).toHaveAttribute('data-side', side)
	}
})

test('OnPopoverTrigger: hover shows the tooltip; a press opens the popover instead', async ({
	page,
}) => {
	await openStory(page, 'fluid-tooltip--on-popover-trigger')
	const button = page.getByRole('button', { name: 'Bookmarks' })
	await button.hover()
	await expect(page.getByRole('tooltip')).toBeVisible()
	await button.click()
	await expect(page.getByRole('dialog', { name: 'Bookmarks' })).toBeVisible()
	await expect(page.getByRole('tooltip')).toBeHidden()
})

test('Controller: one tooltip shows each trigger payload', async ({ page }) => {
	await openStory(page, 'fluid-tooltip--controller')
	await page.getByRole('button', { name: 'Delete' }).hover()
	await expect(page.getByRole('tooltip')).toHaveText('Delete this row')
})

test('composed from the layers: the same tooltip, description and keycap as the pre-bound one', async ({
	page,
}) => {
	await openStory(page, 'fluid-tooltip--composed-from-the-layers')
	for (const name of ['Composed', 'Pre-bound']) {
		const button = page.getByRole('button', { name, exact: true })
		await button.hover()
		await expect(page.getByRole('tooltip')).toBeVisible()
		await expect(button).toHaveAccessibleDescription('Search')
		// The role skips the other trigger's tooltip, kept mounted hidden.
		const shortcut = page
			.getByRole('tooltip')
			.locator('[data-slot="tooltip-shortcut"]')
		await expect(shortcut).toBeVisible()
		// One cap per key (FF's KeyCaps), the last one K.
		await expect(shortcut.locator('> kbd')).toHaveCount(2)
		await expect(shortcut.locator('> kbd').last()).toHaveText('K')
		await page.mouse.move(900, 700)
		await expect(page.getByRole('tooltip')).toBeHidden()
	}
})
