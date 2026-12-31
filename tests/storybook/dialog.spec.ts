import { expect, test, type Page } from '@playwright/test'
import { readFileSync } from 'node:fs'

import { holdAnimations } from '../animation-clock'
import { waitGone, waitSettled } from './popup-frames'
import { collectErrors, openStory } from './story'

// The Dialog on UI SDK (docs/ui-sdk-migration/components/dialog.md): what a
// user and assistive technology observe. Keyboard and focus scenarios as data
// are in tests/conformance/dialog.contract.ts.

const content = '[data-slot="dialog-content"]'
const backdrop = '[data-slot="dialog-backdrop"]'

/**
 * What a `fixed; inset: 0` element fills: the viewport less a scrollbar gutter
 * the modal scroll lock keeps.
 */
const layoutViewport = (page: Page) =>
	page.evaluate(() => {
		const probe = document.createElement('div')
		probe.style.cssText = 'position: fixed; inset: 0'
		document.documentElement.append(probe)
		const { width, height } = probe.getBoundingClientRect()
		probe.remove()
		return { width, height }
	})

/** A generated `motion` value (seconds) from src/styles/tokens.stylex.ts, in ms. */
function generatedMs(key: string) {
	const source = readFileSync(
		new URL('../../src/styles/tokens.stylex.ts', import.meta.url),
		'utf8',
	)
	const value = new RegExp(`\\b${key}: '([\\d.]+)'`).exec(source)?.[1]
	if (!value) throw new Error(`motion.${key} not found in tokens.stylex.ts`)
	return Math.round(Number(value) * 1000)
}

const rect = (page: Page, selector: string) =>
	page
		.locator(selector)
		.last()
		.evaluate((node) => node.getBoundingClientRect().toJSON() as DOMRect)

test('a named, described modal dialog: focus in, inert page, Escape, scrim press and Done', async ({
	page,
}) => {
	const errors = collectErrors(page)
	await openStory(page, 'fluid-dialog--basic')
	const trigger = page.getByRole('button', { name: 'Share' })
	await expect(trigger).toHaveAttribute('aria-haspopup', 'dialog')
	await trigger.click()
	const dialog = page.getByRole('dialog', { name: 'Share this file' })
	await expect(dialog).toBeVisible()
	await expect(dialog).toHaveAttribute('aria-modal', 'true')
	await expect(dialog).toHaveAccessibleDescription(
		'Anyone with the link can view it.',
	)
	await expect(dialog.getByRole('textbox', { name: 'Link' })).toBeFocused()
	// The page behind is inert while it is modal.
	await expect(trigger).toHaveAttribute('inert', '')
	await page.keyboard.press('Escape')
	await expect(dialog).toBeHidden()
	await expect(trigger).toBeFocused()
	await expect(trigger).not.toHaveAttribute('inert')

	await trigger.click()
	await waitSettled(page, content)
	await page.mouse.click(20, 780)
	await expect(dialog).toBeHidden()

	await trigger.click()
	await dialog.getByRole('button', { name: 'Done' }).click()
	await expect(dialog).toBeHidden()
	await expect(trigger).toBeFocused()
	expect(errors).toEqual([])
})

test('the built-in ✕: a 28px ghost button 12px into the top end corner, last in Tab order; it closes the dialog', async ({
	page,
}) => {
	const errors = collectErrors(page)
	await openStory(page, 'fluid-dialog--basic')
	const trigger = page.getByRole('button', { name: 'Share' })
	await trigger.click()
	const dialog = page.getByRole('dialog', { name: 'Share this file' })
	await waitSettled(page, content)
	const close = dialog.getByRole('button', { name: 'Close' })
	await expect(close).toBeVisible()
	const panel = await dialog.boundingBox()
	const box = await close.boundingBox()
	expect([box!.width, box!.height]).toEqual([28, 28])
	expect(Math.round(panel!.y + 12)).toBe(Math.round(box!.y))
	expect(Math.round(panel!.x + panel!.width - 12)).toBe(
		Math.round(box!.x + box!.width),
	)
	// After the content in the DOM: focus lands on the content first.
	await expect(dialog.getByRole('textbox', { name: 'Link' })).toBeFocused()
	await close.click()
	await expect(dialog).toBeHidden()
	await expect(trigger).toBeFocused()

	await openStory(page, 'fluid-dialog--no-close-button')
	await page.getByRole('button', { name: 'Share' }).click()
	const bare = page.getByRole('dialog', { name: 'Share this file' })
	await expect(bare).toBeVisible()
	await expect(bare.getByRole('button', { name: 'Close' })).toHaveCount(0)
	expect(errors).toEqual([])
})

test('the panel is centered in the viewport over a scrim that covers it', async ({
	page,
}) => {
	await openStory(page, 'fluid-dialog--basic')
	await page.getByRole('button', { name: 'Share' }).click()
	await waitSettled(page, content)
	const panel = await rect(page, content)
	const viewport = await layoutViewport(page)
	expect(panel.width).toBe(400)
	expect(Math.abs(panel.x + panel.width / 2 - viewport.width / 2)).toBeLessThan(
		2,
	)
	expect(
		Math.abs(panel.y + panel.height / 2 - viewport.height / 2),
	).toBeLessThan(2)
	// The whole window, the scrollbar's gutter included.
	const scrim = await rect(page, backdrop)
	expect([scrim.x, scrim.y, scrim.width, scrim.height]).toEqual([
		0,
		0,
		page.viewportSize()!.width,
		page.viewportSize()!.height,
	])
	expect(
		await page
			.locator(backdrop)
			.evaluate((node) => getComputedStyle(node).backgroundColor),
	).not.toBe('rgba(0, 0, 0, 0)')
})

for (const [width, px] of [
	['sm', 400],
	['lg', 540],
	['xl', 880],
] as const)
	test(`Widths: width="${width}" is ${px}px, and the panel keeps clear of a narrow viewport`, async ({
		page,
	}) => {
		await openStory(page, 'fluid-dialog--widths', {}, { width })
		await page.getByRole('button', { name: 'Open' }).click()
		await waitSettled(page, content)
		expect((await rect(page, content)).width).toBe(px)
		await page.setViewportSize({ width: 360, height: 640 })
		expect((await rect(page, content)).width).toBe(Math.min(px, 360 - 32))
	})

test('composed from the layers: the same roles, names, modality, focus and dismissal as the pre-bound dialog', async ({
	page,
}) => {
	const errors = collectErrors(page)
	await openStory(page, 'fluid-dialog--composed-from-the-layers')
	for (const name of ['Composed', 'Pre-bound']) {
		const trigger = page.getByRole('button', { name, exact: true })
		await trigger.focus()
		await page.keyboard.press('Enter')
		const dialog = page.getByRole('dialog', { name: `${name} dialog` })
		await expect(dialog).toBeVisible()
		await expect(dialog).toHaveAttribute('aria-modal', 'true')
		await expect(dialog).toHaveAccessibleDescription('Built from the layers.')
		await expect(dialog.getByRole('button', { name: 'Done' })).toBeFocused()
		await waitSettled(page, content)
		expect((await rect(page, content)).width).toBe(400)
		expect((await rect(page, backdrop)).width).toBe(page.viewportSize()!.width)
		await page.keyboard.press('Escape')
		await expect(dialog).toBeHidden()
		await expect(trigger).toBeFocused()
		await waitGone(page, content)
	}
	expect(errors).toEqual([])
})

test('NonModal: no scrim, no aria-modal; Tab leaves to the page and the dialog stays open', async ({
	page,
}) => {
	await openStory(page, 'fluid-dialog--non-modal')
	await page.getByRole('button', { name: 'Notes' }).click()
	const dialog = page.getByRole('dialog', { name: 'Notes' })
	await expect(dialog).toBeVisible()
	await expect(dialog).not.toHaveAttribute('aria-modal', 'true')
	await expect(page.locator(backdrop)).toHaveCount(0)
	await page.getByRole('button', { name: 'Beside' }).click()
	await expect(dialog).toBeVisible()
})

test('NoDismiss: Escape and an outside press are refused and reported; Save closes', async ({
	page,
}) => {
	await openStory(page, 'fluid-dialog--no-dismiss')
	await page.getByRole('button', { name: 'Edit profile' }).click()
	const dialog = page.getByRole('dialog', { name: 'Edit profile' })
	await waitSettled(page, content)
	await page.keyboard.press('Escape')
	await expect(page.locator('[data-readout="refused"]')).toHaveText(
		'Refused: escape-key',
	)
	await page.mouse.click(20, 780)
	await expect(page.locator('[data-readout="refused"]')).toHaveText(
		'Refused: outside-press',
	)
	await expect(dialog).toBeVisible()
	await dialog.getByRole('button', { name: 'Save' }).click()
	await expect(dialog).toBeHidden()
})

test('Controlled: onOpenChange reports the reason and the return value; open set from outside opens it', async ({
	page,
}) => {
	await openStory(page, 'fluid-dialog--controlled')
	await page.getByRole('button', { name: 'Rename' }).click()
	const dialog = page.getByRole('dialog', { name: 'Rename' })
	await expect(page.locator('[data-readout="last"]')).toHaveText(
		'open by trigger-press',
	)
	await dialog.getByRole('button', { name: 'Rename' }).click()
	await expect(dialog).toBeHidden()
	await expect(page.locator('[data-readout="last"]')).toHaveText(
		'closed by close-press (done)',
	)
	await page.getByTestId('toggle-open').dispatchEvent('click')
	await expect(dialog).toBeVisible()
})

test('Controller: a row trigger passes its payload; open() resolves with the answer', async ({
	page,
}) => {
	await openStory(page, 'fluid-dialog--controller')
	await page.getByRole('button', { name: 'Delete Budget' }).click()
	const budget = page.getByRole('dialog', { name: 'Delete Budget?' })
	await expect(budget).toBeVisible()
	await page.keyboard.press('Escape')
	await expect(budget).toBeHidden()
	await page.getByRole('button', { name: 'Open from code' }).click()
	const launch = page.getByRole('dialog', { name: 'Delete Launch plan?' })
	await launch.getByRole('button', { name: 'Delete' }).click()
	await expect(page.locator('[data-readout="answer"]')).toHaveText(
		'close-press: done',
	)
})

test('Nested: Escape closes only the inner dialog and focus returns to its trigger', async ({
	page,
}) => {
	await openStory(page, 'fluid-dialog--nested')
	await page.getByRole('button', { name: 'Settings' }).click()
	const outer = page.getByRole('dialog', { name: 'Settings' })
	await outer.getByRole('button', { name: 'Advanced' }).click()
	const inner = page.getByRole('dialog', { name: 'Advanced settings' })
	await expect(inner).toBeVisible()
	await page.keyboard.press('Escape')
	await expect(inner).toBeHidden()
	await expect(outer).toBeVisible()
	await expect(outer.getByRole('button', { name: 'Advanced' })).toBeFocused()
})

test('Nested: the inner panel rises above the outer one (FF: substrate + 4, so 5 then 8)', async ({
	page,
}) => {
	// Dark, where FF's levels differ in background as well as shadow.
	await openStory(page, 'fluid-dialog--nested', { theme: 'dark' })
	await page.getByRole('button', { name: 'Settings' }).click()
	const outer = page.getByRole('dialog', { name: 'Settings', exact: true })
	await outer.getByRole('button', { name: 'Advanced' }).click()
	const inner = page.getByRole('dialog', { name: 'Advanced settings' })
	await expect(inner).toBeVisible()
	const look = (panel: typeof outer) =>
		panel.evaluate((el) => {
			const s = getComputedStyle(el)
			return { background: s.backgroundColor, shadow: s.boxShadow }
		})
	const [o, i] = [await look(outer), await look(inner)]
	expect(i.background).not.toBe(o.background)
	expect(i.shadow).not.toBe(o.shadow)
})

test('NestedOverlays: a menu, a popover and a select inside the dialog work and leave it open', async ({
	page,
}) => {
	await openStory(page, 'fluid-dialog--nested-overlays')
	await page.getByRole('button', { name: 'Compose' }).click()
	const dialog = page.getByRole('dialog', { name: 'Compose' })
	await dialog.getByRole('button', { name: 'Insert' }).click()
	await page.getByRole('menuitem', { name: 'Table' }).click()
	await expect(page.locator('[data-readout="picked"]')).toHaveText('table')
	await expect(dialog).toBeVisible()

	await dialog.getByRole('button', { name: 'Format' }).click()
	const format = page.getByRole('dialog', { name: 'Format' })
	await expect(format).toBeVisible()
	await page.keyboard.press('Escape')
	await expect(format).toBeHidden()
	await expect(dialog).toBeVisible()

	await dialog.getByRole('combobox', { name: 'Status' }).click()
	await expect(page.getByRole('listbox')).toBeVisible()
	await page.keyboard.press('Escape')
	await expect(page.getByRole('listbox')).toBeHidden()
	await expect(dialog).toBeVisible()
	await page.getByRole('combobox', { name: 'Status' }).click()
	await page.getByRole('option', { name: 'Final' }).click()
	await expect(dialog.getByRole('combobox', { name: 'Status' })).toHaveText(
		/Final/,
	)
	await expect(dialog).toBeVisible()
})

test('Scrollable: the body scrolls inside the panel, which stays within the viewport', async ({
	page,
}) => {
	await openStory(page, 'fluid-dialog--scrollable')
	await page.getByRole('button', { name: 'Terms' }).click()
	const dialog = page.getByRole('dialog', { name: 'Terms of service' })
	await expect(dialog).toBeFocused()
	await waitSettled(page, content)
	const panel = await rect(page, content)
	expect(panel.y).toBeGreaterThanOrEqual(15)
	expect(panel.y + panel.height).toBeLessThanOrEqual(800 - 15)
	const region = dialog.getByRole('region', { name: 'Terms of service' })
	// The scroller fills the panel, so its inset focus ring follows the corners.
	await expect(region).toHaveCSS(
		'border-radius',
		await dialog.evaluate((el) => getComputedStyle(el).borderRadius),
	)
	const scrolls = await region.evaluate(
		(node) => node.scrollHeight > node.clientHeight,
	)
	expect(scrolls).toBe(true)
})

test('motion: the panel enters on the slow spring and leaves on its exit tween; reduced motion drops the travel', async ({
	page,
}) => {
	await openStory(page, 'fluid-dialog--basic')
	await page.getByRole('button', { name: 'Share' }).click()
	await waitSettled(page, content)
	const timing = await page.locator(content).evaluate((node) => {
		const style = getComputedStyle(node)
		return [style.transitionProperty, style.transitionDuration]
	})
	expect(timing).toEqual(['opacity, transform', '0.25s'])
	// The exit, held on its first frame (tests/animation-clock.ts): the panel
	// is `data-ending-style` and fades and moves for `motion.slowExit`, then
	// leaves once its transitions finish.
	await holdAnimations(page, content, 'now')
	await page.keyboard.press('Escape')
	const exit = await page.locator(content).evaluate(async (node) => {
		const deadline = performance.now() + 5000
		while (
			!node.hasAttribute('data-ending-style') ||
			node.getAnimations().length < 2
		) {
			if (performance.now() > deadline) break
			await new Promise(requestAnimationFrame)
		}
		const transitions = node.getAnimations() as (Animation & {
			transitionProperty?: string
		})[]
		return {
			ending: node.hasAttribute('data-ending-style'),
			transitions: transitions
				.map(
					(animation) =>
						`${animation.transitionProperty} ${animation.effect!.getComputedTiming().duration}ms`,
				)
				.sort(),
		}
	})
	const slowExit = generatedMs('slowExit')
	expect(exit).toEqual({
		ending: true,
		transitions: [`opacity ${slowExit}ms`, `transform ${slowExit}ms`],
	})
	await expect(page.locator(content)).toBeVisible()
	await page
		.locator(content)
		.evaluate((node) => node.getAnimations().forEach((a) => a.finish()))
	await waitGone(page, content)
	await page.reload()
	await expect(page.locator('[data-ready]')).toHaveCount(1)

	await page.emulateMedia({ reducedMotion: 'reduce' })
	await page.getByRole('button', { name: 'Share' }).click()
	await waitSettled(page, content)
	const hidden = await page.evaluate((selector) => {
		const node = document.querySelector(selector)!
		node.setAttribute('data-ending-style', '')
		const transform = getComputedStyle(node).transform
		node.removeAttribute('data-ending-style')
		return transform
	}, content)
	expect(hidden).toBe('none')
})

test('Presentation sheet: a full-width sheet on the bottom edge that UI SDK moves', async ({
	page,
}) => {
	await openStory(
		page,
		'fluid-dialog--presentation',
		{},
		{
			presentation: 'sheet',
		},
	)
	await page.getByRole('button', { name: 'Add reminder' }).click()
	const dialog = page.getByRole('dialog', { name: 'New reminder' })
	await expect(dialog).toHaveAttribute('data-presentation', 'sheet')
	await waitSettled(page, content)
	const viewport = await layoutViewport(page)
	await expect
		.poll(async () => {
			const box = await rect(page, content)
			return [Math.round(box.width), Math.round(box.y + box.height)]
		})
		.toEqual([viewport.width, viewport.height])
	await page.keyboard.press('Escape')
	await expect(dialog).toBeHidden()
})

test('Native: attributes and handlers reach the hosts, and Glaze styles stay', async ({
	page,
}) => {
	await openStory(page, 'fluid-dialog--native')
	const trigger = page.getByRole('button', { name: 'Native' })
	await expect(trigger).toHaveAttribute('data-probe', 'trigger')
	await trigger.click()
	const dialog = page.getByRole('dialog', { name: 'Native' })
	await expect(dialog).toHaveAttribute('id', 'native-dialog')
	await expect(dialog).toHaveAttribute('data-probe', 'content')
	await expect(page.locator(backdrop)).toHaveAttribute('data-probe', 'backdrop')
	expect(
		await dialog.evaluate((node) => [
			getComputedStyle(node).borderTopColor,
			getComputedStyle(node).width,
		]),
	).toEqual(['rgb(255, 0, 0)', '400px'])
	await page.keyboard.press('Tab')
	await expect(page.locator('[data-readout="keys"]')).not.toHaveText('0')
})
