import type { Locator } from '@playwright/test'

import { expect, test } from '@playwright/test'

import { storyUrl } from './storybook/story'

// The sharp shape (FF shapeMap.sharp): every role 1px, and the full-radius
// parts (`shape.round`: switch, slider, carousel dots, checkbox corner cap) go
// square. Rounded keeps the capsules and the checkbox's 5px corner.
const radius = (locator: Locator) =>
	locator.evaluate((element) =>
		Number.parseFloat(getComputedStyle(element).borderTopLeftRadius),
	)

test.describe('sharp shape', () => {
	test('switch track and thumb', async ({ page }) => {
		await page.goto(storyUrl('fluid-switch--basic', { shape: 'sharp' }))
		const track = page.locator('[data-slot="switch"]').first()
		expect(await radius(track)).toBe(0)
		expect(
			await radius(page.locator('[data-slot="switch-thumb"]').first()),
		).toBe(0)
		await page.goto(storyUrl('fluid-switch--basic', { shape: 'rounded' }))
		expect(
			await radius(page.locator('[data-slot="switch"]').first()),
		).toBeGreaterThan(100)
	})

	test('checkbox corner', async ({ page }) => {
		for (const [shape, corner] of [
			['sharp', 0],
			['rounded', 5],
		] as const) {
			await page.goto(storyUrl('fluid-checkbox--standalone', { shape }))
			const box = page.locator('[data-slot="checkbox"]').first()
			expect(await radius(box)).toBe(corner)
		}
	})
})
