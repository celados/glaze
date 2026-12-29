import { expect, test } from '@playwright/test'

import { storyUrl } from './storybook/story'

// An icon-only Select trigger for narrow layouts.
test('an icon-only Select trigger is a named square that still selects', async ({
	page,
}) => {
	await page.goto(storyUrl('fluid-select--icon-only'))
	const trigger = page.getByRole('combobox', { name: 'Language' })
	await expect(trigger).toBeVisible()
	const box = (await trigger.boundingBox())!
	expect(Math.round(box.width)).toBe(36)
	expect(Math.round(box.height)).toBe(36)
	// Only the glyph shows; the chosen label is in the trigger, visually hidden.
	await expect(trigger.locator('svg')).toHaveCount(1)
	await expect(trigger).toContainText('English')
	// The value box is visually hidden (1px, clipped), not removed.
	expect(
		await trigger.evaluate((button) =>
			[...button.querySelectorAll('span')].some((span) => {
				const style = getComputedStyle(span)
				return (
					span.textContent === 'English' &&
					style.clipPath === 'inset(50%)' &&
					span.getBoundingClientRect().width <= 1
				)
			}),
		),
	).toBe(true)
	await trigger.click()
	await page.getByRole('option', { name: '日本語' }).click()
	await expect(trigger).toContainText('日本語')
	await expect(page.getByRole('listbox')).toBeHidden()
	await expect(trigger).toBeFocused()
})
