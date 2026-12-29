import { expect, test, type Locator } from '@playwright/test'

import { settle, storyUrl } from './storybook/story'

// App-facing contracts of the `input()` style function: FF's 1px border and the
// neutral focus border (never the browser's focus outline), the size/shape pins,
// aria-invalid and multiline.
const focusStyle = (locator: Locator) =>
	locator.evaluate((el) => {
		const style = getComputedStyle(el)
		return {
			outlineStyle: style.outlineStyle,
			outlineWidth: style.outlineWidth,
			borderWidth: style.borderTopWidth,
			border: style.borderTopColor,
			background: style.backgroundColor,
		}
	})

test.describe('input()', () => {
	test('focus darkens the border, not the browser outline', async ({
		page,
	}) => {
		await page.goto(storyUrl('fluid-input--default'))
		const field = page.getByRole('textbox', { name: 'Name' })
		const rest = await focusStyle(field)
		await field.focus()
		// The border is there at rest; its color transitions over 80ms: read it
		// once settled.
		expect(rest.borderWidth).toBe('1px')
		await settle(field)
		expect((await focusStyle(field)).border).not.toBe(rest.border)
		expect((await focusStyle(field)).outlineStyle).toBe('none')
		// Hover adds the fill only (a focused field stays clear).
		await field.blur()
		await field.hover()
		await expect
			.poll(async () => (await focusStyle(field)).background)
			.not.toBe(rest.background)
	})

	test('size and shape pins', async ({ page }) => {
		await page.goto(storyUrl('fluid-input--sizes-and-shapes'))
		const height = (name: string) =>
			page.getByRole('textbox', { name, exact: true }).evaluate((el) => ({
				height: el.getBoundingClientRect().height,
				radius: getComputedStyle(el).borderTopLeftRadius,
			}))
		const standard = await height('Default size, rounded')
		const compact = await height('Compact')
		const pill = await height('Pill')
		expect(compact.height).toBeLessThan(standard.height)
		expect(parseFloat(pill.radius)).toBeGreaterThan(parseFloat(standard.radius))
	})

	test('aria-invalid rests on the red ring; focus wins with the neutral one', async ({
		page,
	}) => {
		await page.goto(storyUrl('fluid-input--invalid'))
		const field = page.getByRole('textbox', { name: 'Email' })
		await settle(field)
		const invalidRest = await focusStyle(field)
		await field.focus()
		await settle(field)
		const invalidFocused = await focusStyle(field)
		expect(invalidFocused.outlineStyle).toBe('none')
		await page.goto(storyUrl('fluid-input--default'))
		const plain = page.getByRole('textbox', { name: 'Name' })
		await settle(plain)
		const plainRest = await focusStyle(plain)
		await plain.focus()
		await settle(plain)
		// The red border is the destructive mix, not the border token; the
		// focused borders are the same neutral one.
		expect(invalidRest.border).not.toBe(plainRest.border)
		expect(invalidFocused.border).toBe((await focusStyle(plain)).border)
	})

	test('disabled is dimmed-out and not focusable', async ({ page }) => {
		await page.goto(storyUrl('fluid-input--disabled'))
		const field = page.getByRole('textbox', { name: 'Workspace' })
		await expect(field).toBeDisabled()
		await expect(field).toHaveCSS('cursor', 'default')
	})

	test('multiline gives a textarea of three lines that grows to ten', async ({
		page,
	}) => {
		await page.goto(storyUrl('fluid-input--textarea'))
		const area = page.getByRole('textbox', { name: 'Notes' })
		await expect(area).toHaveCSS('resize', 'none')
		const box = await area.boundingBox()
		expect(box!.height).toBeCloseTo(76, 0)
		await area.fill(
			Array.from({ length: 14 }, (_, i) => `Line ${i}`).join('\n'),
		)
		await expect
			.poll(async () => (await area.boundingBox())!.height)
			.toBeCloseTo(216, 0)
	})

	test('extra styles compose after the recipe', async ({ page }) => {
		await page.goto(storyUrl('fluid-input--extra-styles'))
		await expect(
			page.getByRole('textbox', { name: 'Extra style: narrow' }),
		).toHaveCSS('width', '160px')
	})

	test('the Popover share field is styled, with no browser outline', async ({
		page,
	}) => {
		await page.goto(storyUrl('fluid-popover--open'))
		const link = page.getByRole('textbox', { name: 'Link' })
		await expect(link).toBeVisible()
		await link.focus()
		await settle(link)
		const style = await focusStyle(link)
		expect(style.outlineStyle).toBe('none')
		expect(style.borderWidth).toBe('1px')
		await expect(link).toHaveCSS('padding-left', '12px')
	})
})
