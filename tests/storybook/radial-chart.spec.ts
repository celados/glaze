import { expect, test } from '@playwright/test'

import { collectErrors, storyUrl } from './story'

test('radial chart selects bins using keyboard and clears on Escape', async ({
	page,
}) => {
	const errors = collectErrors(page)
	await page.goto(storyUrl('charts-radial-chart--overview'))
	const svg = page.getByRole('img', {
		name: 'Pull requests by time of day',
		exact: true,
	})
	await expect(svg).toBeVisible()
	await svg.focus()
	await page.keyboard.press('Home')
	await expect(page.getByText('merged at 00:00', { exact: true })).toBeVisible()
	await page.keyboard.press('End')
	await expect(page.getByText('merged at 23:45', { exact: true })).toBeVisible()
	await page.keyboard.press('Escape')
	await expect(page.getByText('merged by 14:30', { exact: true })).toBeVisible()
	expect(errors).toEqual([])
})

test('radial data and width updates retain the focused SVG and keyboard interaction', async ({
	page,
}) => {
	const errors = collectErrors(page)
	await page.goto(storyUrl('charts-radial-chart--live-data'))
	const svg = page.getByTestId('live-radial-chart').locator('svg')
	await expect(svg).toBeVisible()
	await svg.focus()
	const original = await svg.elementHandle()
	await expect(svg).toBeFocused()
	await expect(page.locator('[data-readout="radial-selected"]')).toHaveText('1')
	await expect(svg).toHaveAttribute('viewBox', '-240 -240 480 480')
	await page.keyboard.press('u')
	await expect(page.locator('[data-readout="radial-data"]')).toHaveText(
		'updated',
	)
	await expect(svg).toHaveAttribute('viewBox', '-320 -320 640 640')
	await expect(page.getByRole('img', { name: '50', exact: true })).toBeVisible()
	await expect(svg).toBeFocused()
	expect(await svg.evaluate((node, before) => node === before, original)).toBe(
		true,
	)
	await page.keyboard.press('ArrowRight')
	await expect(page.locator('[data-readout="radial-selected"]')).toHaveText('2')
	await expect(page.getByText('Gamma', { exact: true })).toBeVisible()
	expect(errors).toEqual([])
})

test('radial keyboard follows an externally changed controlled selection', async ({
	page,
}) => {
	const errors = collectErrors(page)
	await page.goto(storyUrl('charts-radial-chart--live-data'))
	const svg = page.getByRole('img', { name: 'Live radial values', exact: true })
	await expect(svg).toBeVisible()
	await svg.focus()
	await expect(page.locator('[data-readout="radial-selected"]')).toHaveText('1')
	// Dispatch the external control without moving focus, preserving the prior pointer cache.
	await page
		.getByRole('button', { name: 'Select first bin', exact: true })
		.dispatchEvent('click')
	await expect(page.locator('[data-readout="radial-selected"]')).toHaveText('0')
	await page.keyboard.press('ArrowRight')
	await expect(page.locator('[data-readout="radial-selected"]')).toHaveText('1')
	await expect(page.getByText('Beta', { exact: true })).toBeVisible()
	expect(errors).toEqual([])
})
