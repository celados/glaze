import { expect, test, type Page } from '@playwright/test'

import { openStory } from './story'

// DialogContent's development guard (src/components/dialog.tsx): a body that
// draws a second ✕ beside the built-in one warns, also when the ✕ mounts after
// the dialog opened; an icon-only close for another action (Save and close)
// and a nested dialog's own ✕ stay silent.

const story = 'probes--dialog-close-guard'

// The guard exists only in development builds (Solid's DEV); CI runs the e2e on
// the static production build (GLAZE_STORYBOOK_STATIC), where nothing can warn.
const warnsOnlyInDev = () =>
	test.skip(
		process.env.GLAZE_STORYBOOK_STATIC === 'true',
		'the guard is stripped from production builds',
	)

function guardWarnings(page: Page) {
	const warnings: string[] = []
	page.on('console', (message) => {
		if (/^\[glaze\] DialogContent draws its own close/.test(message.text()))
			warnings.push(message.text())
	})
	return warnings
}

async function open(page: Page, name: string) {
	await page.locator(`[data-case="${name}"]`).click()
	const dialog = page.getByRole('dialog').last()
	await expect(dialog).toBeVisible()
	return dialog
}

test('a second ✕ in the body warns once', async ({ page }) => {
	warnsOnlyInDev()
	const warnings = guardWarnings(page)
	await openStory(page, story)
	const dialog = await open(page, 'duplicate')
	await expect(dialog.getByRole('button', { name: 'Close' })).toHaveCount(2)
	await expect.poll(() => warnings.length).toBe(1)
})

test('a ✕ the body mounts after opening warns when it appears', async ({
	page,
}) => {
	warnsOnlyInDev()
	const warnings = guardWarnings(page)
	await openStory(page, story)
	const dialog = await open(page, 'late')
	// Settled and open with one ✕: nothing yet.
	await expect(dialog.getByRole('button', { name: 'Close' })).toHaveCount(1)
	await page.evaluate(
		() => new Promise((resolve) => requestAnimationFrame(resolve)),
	)
	expect(warnings).toEqual([])
	await dialog.getByRole('button', { name: 'Next' }).click()
	await expect(dialog.getByRole('button', { name: 'Close' })).toHaveCount(2)
	await expect.poll(() => warnings.length).toBe(1)
})

test('an icon-only Save and close is not a second ✕', async ({ page }) => {
	const warnings = guardWarnings(page)
	await openStory(page, story)
	const dialog = await open(page, 'save-close')
	await expect(
		dialog.getByRole('button', { name: 'Save and close' }),
	).toBeVisible()
	await dialog.getByRole('button', { name: 'Save and close' }).hover()
	await page.evaluate(
		() => new Promise((resolve) => requestAnimationFrame(resolve)),
	)
	expect(warnings).toEqual([])
})

test("a nested dialog's ✕ belongs to it, not to its parent", async ({
	page,
}) => {
	const warnings = guardWarnings(page)
	await openStory(page, story)
	const parent = await open(page, 'nested')
	await parent.locator('[data-case="nested-child"]').click()
	const child = page.getByRole('dialog', { name: 'Child' })
	await expect(child).toBeVisible()
	await expect(child.getByRole('button', { name: 'Close' })).toHaveCount(1)
	await page.evaluate(
		() => new Promise((resolve) => requestAnimationFrame(resolve)),
	)
	expect(warnings).toEqual([])
})
