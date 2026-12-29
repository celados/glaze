import type { Locator } from '@playwright/test'

import { expect, test } from '@playwright/test'

import { collectErrors, storyUrl } from './story'

// Glaze's StyleX class and inline style beside the app's `class` / `style` on
// Switch, Popover and ScrollArea (src/stylex/compose.ts). StyleX
// writes a dynamic value as an inline custom property; it must reach the
// element whole, whatever `;` it contains, as a structured style, never through
// a CSS text parser. The probe is stories/previews/style-merge-probe.tsx.

const svg = '<svg xmlns="http://www.w3.org/2000/svg" width="4" height="4"/>'
const quoted = `base64,${Buffer.from(svg).toString('base64')}`
const parens = 'utf8,%3Csvg%20xmlns=%22http://www.w3.org/2000/svg%22/%3E'

const look = (part: Locator) =>
	part.evaluate((el) => {
		const css = getComputedStyle(el)
		return {
			image: css.backgroundImage,
			font: css.fontFamily,
			gap: css.columnGap,
			user: css.getPropertyValue('--probe-user').trim(),
		}
	})

/** Every dynamic value whole: both images, the quoted font and the gap. */
async function expectPainted(part: Locator, font: string, gap: string) {
	await expect.poll(async () => (await look(part)).gap).toBe(gap)
	const values = await look(part)
	expect(values.image).toContain(quoted)
	expect(values.image).toContain(parens)
	expect(values.font).toBe(`"${font};colon", serif`)
	return values
}

const mark = (part: Locator) =>
	part.evaluate((el) => {
		;(el as unknown as { probe: boolean }).probe = true
	})
const marked = (part: Locator) =>
	part.evaluate((el) => (el as unknown as { probe?: boolean }).probe === true)

test.describe('style merge', () => {
	test.beforeEach(async ({ page }) => {
		await page.goto(storyUrl('probes--style-merge'))
		await expect(
			page.getByRole('switch', { name: 'Object style' }),
		).toBeVisible()
	})

	test('Switch: dynamic values reach the track whole, beside a style object and a style function', async ({
		page,
	}) => {
		const errors = collectErrors(page)
		const object = page.getByRole('switch', { name: 'Object style' })
		const fn = page.getByRole('switch', { name: 'Function style' })
		expect((await expectPainted(object, 'semi', '50px')).user).toBe('object')
		expect((await expectPainted(fn, 'semi', '50px')).user).toBe('off')
		await fn.click()
		await expect.poll(async () => (await look(fn)).user).toBe('on')
		await expectPainted(fn, 'semi', '50px')
		// A new value updates the same element.
		await mark(object)
		await page.getByRole('button', { name: 'Repaint' }).first().click()
		expect((await expectPainted(object, 'other', '60px')).user).toBe('object')
		expect(await marked(object)).toBe(true)
		expect(errors).toEqual([])
	})

	test("Popover: dynamic values reach the panel whole, beside the app's style, and UI SDK's positioning variables stay", async ({
		page,
	}) => {
		const errors = collectErrors(page)
		const panel = page.getByRole('dialog', { name: 'Painted' })
		await expect(panel).toBeVisible()
		expect((await expectPainted(panel, 'semi', '50px')).user).toBe('object')
		const positioning = () =>
			panel.evaluate((el) => ({
				origin: el.style.getPropertyValue('--transform-origin'),
				height: el.style.getPropertyValue('--available-height'),
			}))
		await expect.poll(async () => (await positioning()).origin).not.toBe('')
		expect((await positioning()).height).not.toBe('')
		await mark(panel)
		await panel.getByRole('button', { name: 'Repaint' }).click()
		await expectPainted(panel, 'other', '60px')
		// The app's style swapped to a function of the content state.
		await panel.getByRole('button', { name: 'Function style' }).click()
		await expect.poll(async () => (await look(panel)).user).toBe('open')
		await expectPainted(panel, 'other', '60px')
		expect((await positioning()).origin).not.toBe('')
		expect((await positioning()).height).not.toBe('')
		await expect(panel).toBeVisible()
		expect(await marked(panel)).toBe(true)
		expect(errors).toEqual([])
	})

	test("ScrollArea: dynamic values reach the root, viewport and content whole, beside UI SDK's inline styles", async ({
		page,
	}) => {
		const errors = collectErrors(page)
		const viewport = page.getByRole('region', { name: 'Painted area' })
		const root = viewport.locator('xpath=..')
		const content = viewport.locator('xpath=./*[1]')
		await expectPainted(root, 'semi', '50px')
		await expectPainted(viewport, 'semi', '50px')
		await expectPainted(content, 'semi', '50px')
		// What UI SDK writes inline on the viewport stays beside the recipe.
		const own = await viewport.evaluate((el) => ({
			overflow: el.style.overflow,
			scrollbarWidth: el.style.scrollbarWidth,
		}))
		expect(own).toEqual({ overflow: 'auto', scrollbarWidth: 'none' })
		await mark(content)
		await page.getByRole('button', { name: 'Repaint' }).first().click()
		await expectPainted(viewport, 'other', '60px')
		await expectPainted(content, 'other', '60px')
		expect(await marked(content)).toBe(true)
		expect(errors).toEqual([])
	})
})
