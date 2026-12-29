import { expect, test } from '@playwright/test'

import { collectErrors, storyUrl } from './story'

// `motion/group` on its own (stories/previews/fluid-group-probe.tsx).

test.beforeEach(async ({ page }) => {
	await page.goto(storyUrl('probes--fluid-group'))
	await expect(page.getByTestId('row-0')).toBeVisible()
})

test('attachFluidGroup returns its cleanup: a function, after which nothing lights', async ({
	page,
}) => {
	const errors = collectErrors(page)
	const list = page.getByTestId('row-0').locator('..')
	await expect(page.locator('[data-readout]')).toHaveText('function')
	await page.getByRole('button', { name: 'Detach' }).click()
	await page.getByTestId('row-0').hover()
	await page.waitForTimeout(100)
	await expect(list.locator('[data-fluid-layer]')).toHaveCount(0)
	expect(errors).toEqual([])
})

test('a dynamic highlight keeps its inline variable', async ({ page }) => {
	await page.getByTestId('row-0').hover()
	// Hovered, the only layer the group paints is the highlight.
	const highlight = page.locator('[data-fluid-layer]')
	await expect
		.poll(() =>
			highlight.evaluate((el) => getComputedStyle(el).backgroundColor),
		)
		.toBe('rgb(255, 0, 0)')
})

test('arrow keys pass over a disabled row and leave a handled key alone', async ({
	page,
}) => {
	await page.getByTestId('row-0').focus()
	await page.keyboard.press('ArrowDown')
	await expect(page.getByTestId('row-2')).toBeFocused()
	// The row's own handler prevents ArrowUp: the group does not move.
	await page.keyboard.press('ArrowUp')
	await expect(page.getByTestId('row-2')).toBeFocused()
	await page.keyboard.press('Home')
	await expect(page.getByTestId('row-0')).toBeFocused()
	await page.keyboard.press('ArrowUp')
	await expect(page.getByTestId('row-2')).toBeFocused()
})

test('attachFluidDot reads data-checked by presence', async ({ page }) => {
	const dot = page.getByTestId('dot')
	const display = () => dot.evaluate((el) => getComputedStyle(el).display)
	await expect(dot).toHaveAttribute('data-checked', '')
	expect(await display()).not.toBe('none')
	await page.getByRole('button', { name: 'Toggle dot' }).click()
	await expect.poll(display).toBe('none')
	await page.getByRole('button', { name: 'Toggle dot' }).click()
	await expect.poll(display).not.toBe('none')
})
