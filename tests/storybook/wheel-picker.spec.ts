import { expect, test } from '@playwright/test'

import { collectErrors, openStory } from './story'

// WheelPicker (patterns/effects/wheel-picker) through the date-of-birth demo
// in stories/previews/gesture-input-previews.tsx: three UI SDK Listboxes bound
// with bindScrollPicker.

const STORY = 'patterns-effects-wheel-picker--default'

test('each wheel is a listbox with its value selected', async ({ page }) => {
	const errors = collectErrors(page)
	await openStory(page, STORY)
	for (const [name, value] of [
		['Month', 'June'],
		['Day', '9'],
		['Year', '2004'],
	]) {
		const list = page.getByRole('listbox', { name })
		await expect(list).toBeVisible()
		await expect(
			list.getByRole('option', { name: value, exact: true }),
		).toHaveAttribute('aria-selected', 'true')
	}
	await expect(page.getByText('June 9, 2004')).toBeVisible()
	expect(errors).toEqual([])
})

test('keys select and the wheel glides to the choice', async ({ page }) => {
	const errors = collectErrors(page)
	await openStory(page, STORY)
	const month = page.getByRole('listbox', { name: 'Month' })
	await month.focus()
	await expect(month).toBeFocused()
	await page.keyboard.press('ArrowDown')
	await expect(page.getByText('July 9, 2004')).toBeVisible()
	await expect(month.getByRole('option', { name: 'July' })).toHaveAttribute(
		'aria-selected',
		'true',
	)
	await expect(month).toHaveAttribute(
		'aria-activedescendant',
		(await month.getByRole('option', { name: 'July' }).getAttribute('id'))!,
	)
	// The selected option comes to rest at the center of the wheel.
	await expect
		.poll(async () => {
			const [box, option] = await Promise.all([
				month.boundingBox(),
				month.getByRole('option', { name: 'July' }).boundingBox(),
			])
			return Math.abs(
				box!.y + box!.height / 2 - (option!.y + option!.height / 2),
			)
		})
		.toBeLessThan(3)
	expect(errors).toEqual([])
})

test('scrolling the wheel selects the option at its center', async ({
	page,
}) => {
	const errors = collectErrors(page)
	await openStory(page, STORY)
	const year = page.getByRole('listbox', { name: 'Year' })
	await year.hover()
	await page.mouse.wheel(0, 42 * 3)
	await expect(page.getByText('June 9, 2007')).toBeVisible()
	await expect(year.getByRole('option', { name: '2007' })).toHaveAttribute(
		'aria-selected',
		'true',
	)
	expect(errors).toEqual([])
})

test('days the month lacks are passed over', async ({ page }) => {
	const errors = collectErrors(page)
	await openStory(page, STORY)
	const day = page.getByRole('listbox', { name: 'Day' })
	await expect(day.getByRole('option', { name: '31' })).toHaveAttribute(
		'aria-disabled',
		'true',
	)
	await day.focus()
	await page.keyboard.press('End')
	await expect(page.getByText('June 30, 2004')).toBeVisible()
	const month = page.getByRole('listbox', { name: 'Month' })
	await month.focus()
	await page.keyboard.press('Home')
	await page.keyboard.press('ArrowDown')
	await expect(page.getByText('February 29, 2004')).toBeVisible()
	await expect(day.getByRole('option', { name: '30' })).toHaveAttribute(
		'aria-disabled',
		'true',
	)
	expect(errors).toEqual([])
})
