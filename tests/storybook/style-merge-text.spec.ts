import type { Page } from '@playwright/test'

import { expect, test } from '@playwright/test'

import { storyUrl } from './story'

// A `style` given as CSS text keeps Solid's text semantics: when a dynamic
// recipe value changes, Solid rewrites the whole inline style, and what UI SDK
// wrote inline (a popup's position) is lost. The merge parses nothing to prevent
// it (src/stylex/compose.ts); a development build says so once.
// The built Storybook is a production build and says nothing. The probes are in
// stories/previews/style-merge-probe.tsx.

function collectWarnings(page: Page) {
	const warnings: string[] = []
	page.on('console', (message) => {
		if (message.type() === 'warning' && message.text().includes('[glaze]'))
			warnings.push(message.text())
	})
	return warnings
}

const development = process.env.GLAZE_STORYBOOK_STATIC !== 'true'

test('a text style beside a dynamic recipe is warned about once, in development only', async ({
	page,
}) => {
	const warnings = collectWarnings(page)
	await page.goto(storyUrl('probes--style-merge-text'))
	const text = page.getByRole('switch', { name: 'Text style', exact: true })
	await expect(text).toBeVisible()
	// The text still applies, behind the recipe's declarations.
	await expect
		.poll(() =>
			text.evaluate((el) => {
				const css = getComputedStyle(el)
				return [css.columnGap, css.getPropertyValue('--probe-user').trim()]
			}),
		)
		.toEqual(['50px', 'text'])
	// Two parts took text, and each state change merges again: still one warning.
	await text.click()
	await page.getByRole('switch', { name: 'Text style again' }).click()
	await expect(text).toBeChecked()
	if (!development) {
		expect(warnings).toEqual([])
		return
	}
	expect(warnings).toHaveLength(1)
	expect(warnings[0]).toMatch(/`style`.*an object or a function/)
})

test('object and function styles are not warned about', async ({ page }) => {
	const warnings = collectWarnings(page)
	await page.goto(storyUrl('probes--style-merge'))
	const fn = page.getByRole('switch', { name: 'Function style' })
	await expect(fn).toBeVisible()
	await fn.click()
	await page.getByRole('button', { name: 'Repaint' }).first().click()
	await expect(fn).toBeChecked()
	expect(warnings).toEqual([])
})
