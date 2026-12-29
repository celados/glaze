import { expect, test, type Locator } from '@playwright/test'

import { storyUrl } from './storybook/story'

const bg = (locator: Locator) =>
	locator.evaluate((el) => getComputedStyle(el).backgroundColor)

for (const theme of ['light', 'dark'] as const)
	test.describe(`toned controls (${theme})`, () => {
		const ink = theme === 'light' ? 'rgb(23, 23, 23)' : 'rgb(245, 245, 245)'

		test('a Badge takes a status, a brand bundle and high contrast', async ({
			page,
		}) => {
			await page.goto(storyUrl('fluid-badge--toned', { theme }))
			const badge = (row: string, key: string) =>
				page.locator(`[data-row="${row}"] [data-key="${key}"]`)
			const dot = (key: string) => badge('dot', key).locator('span').first()
			// A status' dot is FF's own solid fill of that mode.
			await expect(dot('danger')).toHaveCSS(
				'background-color',
				theme === 'light' ? 'rgb(239, 68, 68)' : 'rgb(252, 165, 165)',
			)
			await expect(dot('success')).toHaveCSS(
				'background-color',
				theme === 'light' ? 'rgb(34, 197, 94)' : 'rgb(134, 239, 172)',
			)
			// A brand bundle brings its own scale (Radix violet, step 9).
			await expect(dot('violet')).toHaveCSS(
				'background-color',
				'rgb(110, 86, 207)',
			)
			// High contrast moves the dot to step 12 of the same scale.
			expect(await bg(dot('high-contrast'))).not.toBe(await bg(dot('violet')))
			// Solid: each color tints its own fill; the label stays ink.
			const tints = await Promise.all(
				['danger', 'success', 'violet', 'high-contrast', 'neutral'].map((key) =>
					bg(badge('solid', key)),
				),
			)
			expect(new Set(tints).size).toBe(5)
			await expect(badge('solid', 'danger')).toHaveCSS('color', ink)
		})
	})
