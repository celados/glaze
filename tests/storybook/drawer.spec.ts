import { expect, test, type Page } from '@playwright/test'

import { waitGone } from './popup-frames'
import { collectErrors, openStory } from './story'

// The Drawer on UI SDK (docs/ui-sdk-migration/components/drawer.md): what a
// user and assistive technology observe. UI SDK moves the sheet; Glaze's part
// is its size, corners, scrim and grip. Keyboard scenarios as data are in
// tests/conformance/drawer.contract.ts.

const content = '[data-slot="drawer-content"]'

const rect = (page: Page, selector: string) =>
	page
		.locator(selector)
		.evaluate((node) => node.getBoundingClientRect().toJSON() as DOMRect)

/**
 * Waits until the sheet holds focus and UI SDK has stopped moving it. The
 * backdrop can precede the lazy sheet on first open (vercel-labs/ui#2374), and
 * until focus enters the sheet its dismiss layer hears no Escape.
 */
const rest = async (page: Page) => {
	await expect
		.poll(() =>
			page
				.locator(content)
				.evaluate((node) => node.contains(document.activeElement))
				.catch(() => false),
		)
		.toBe(true)
	await expect
		.poll(() =>
			page.locator(content).evaluate((node) => {
				const style = getComputedStyle(node)
				return `${style.translate}|${node.hasAttribute('data-starting-style')}`
			}),
		)
		.toMatch(/^(none|0px)\|false$/)
}

test('a bottom sheet: named, modal, the grip, Escape and Done; focus returns', async ({
	page,
}) => {
	const errors = collectErrors(page)
	await openStory(page, 'fluid-drawer--default')
	const trigger = page.getByRole('button', { name: 'Filters' })
	await trigger.click()
	const sheet = page.getByRole('dialog', { name: 'Filters' })
	await expect(sheet).toBeVisible()
	await expect(sheet).toHaveAttribute('aria-modal', 'true')
	await expect(sheet).toHaveAccessibleDescription('Narrow down the results.')
	await rest(page)
	const box = await rect(page, content)
	const viewport = page.viewportSize()!
	expect(Math.round(box.y + box.height)).toBe(viewport.height)
	expect(box.x).toBe(0)
	const corners = await page.locator(content).evaluate((node) => {
		const style = getComputedStyle(node)
		return [style.borderTopLeftRadius, style.borderBottomLeftRadius]
	})
	expect(corners).toEqual(['24px', '0px'])
	const grip = page.getByRole('button', { name: 'Resize' })
	expect((await grip.boundingBox())!.width).toBe(48)
	await page.keyboard.press('Escape')
	await expect(sheet).toBeHidden()
	await expect(trigger).toBeFocused()

	await trigger.click()
	await sheet.getByRole('button', { name: 'Done' }).click()
	await expect(sheet).toBeHidden()
	expect(errors).toEqual([])
})

for (const side of ['left', 'right', 'top'] as const)
	test(`Sides: side="${side}" docks to that edge and rounds the inner one`, async ({
		page,
	}) => {
		await openStory(page, 'fluid-drawer--sides', {}, { side })
		await page.getByRole('button', { name: 'Navigation' }).click()
		const sheet = page.getByRole('dialog', { name: 'Navigation' })
		await expect(sheet).toHaveAttribute('data-side', side)
		await rest(page)
		const box = await rect(page, content)
		const viewport = page.viewportSize()!
		if (side === 'left') expect(box.x).toBe(0)
		if (side === 'top') expect(box.y).toBe(0)
		if (side === 'right')
			expect(box.x + box.width).toBeGreaterThan(viewport.width - 20)
		if (side !== 'top') {
			expect(box.width).toBe(400)
			expect(Math.round(box.height)).toBe(viewport.height)
		}
		const inner = await page.locator(content).evaluate((node, side) => {
			const style = getComputedStyle(node)
			return side === 'left'
				? style.borderTopRightRadius
				: side === 'right'
					? style.borderTopLeftRadius
					: style.borderBottomLeftRadius
		}, side)
		expect(inner).toBe('24px')
	})

test('SnapPoints: opens at half, the handle steps to full and the controlled point follows', async ({
	page,
}) => {
	await openStory(page, 'fluid-drawer--snap-points')
	await page.getByRole('button', { name: 'Details' }).click()
	const sheet = page.getByRole('dialog', { name: 'Order details' })
	await expect(sheet).toHaveAttribute('data-snap-point', '0.5')
	await expect(sheet).not.toHaveAttribute('data-expanded')
	await page.getByRole('button', { name: 'Resize' }).click()
	await expect(page.locator('[data-readout="snap"]')).toHaveText('1')
	await expect(sheet).toHaveAttribute('data-expanded', '')
})

test('NoDismiss: Escape is refused and reported; Done closes', async ({
	page,
}) => {
	await openStory(page, 'fluid-drawer--no-dismiss')
	await page.getByRole('button', { name: 'Checkout' }).click()
	const sheet = page.getByRole('dialog', { name: 'Checkout' })
	await rest(page)
	await page.keyboard.press('Escape')
	await expect(page.locator('[data-readout="refused"]')).toHaveText(
		'Refused: escape-key',
	)
	await expect(sheet).toBeVisible()
	await sheet.getByRole('button', { name: 'Done' }).click()
	await expect(sheet).toBeHidden()
})

for (const side of ['bottom', 'right']) {
	test(`Scrollable: the notes stay visible inside the ${side} sheet`, async ({
		page,
	}) => {
		await openStory(page, 'fluid-drawer--scrollable', {}, { side })
		await page.getByRole('button', { name: 'Release notes' }).click()
		await rest(page)
		const box = await rect(page, content)
		if (side === 'bottom') expect(box.y).toBeGreaterThanOrEqual(47)
		else expect(box.x).toBeGreaterThanOrEqual(47)
		const region = page.getByRole('region', { name: 'Notes' })
		// A collapsed flex item can overflow even with no visible content.
		await expect(region.getByText(/^Note 1\./)).toBeInViewport({ ratio: 1 })
		await expect(region).toHaveCSS('border-top-left-radius', '0px')
		await expect(region).toHaveCSS('border-bottom-left-radius', '0px')
		expect(
			await region.evaluate((node) => node.scrollHeight > node.clientHeight),
		).toBe(true)
	})
}

test('Controller: an action sheet resolves open() with the chosen value', async ({
	page,
}) => {
	await openStory(page, 'fluid-drawer--controller')
	await page.getByRole('button', { name: 'Photo options' }).click()
	await page
		.getByRole('dialog', { name: 'Beach.jpg' })
		.getByRole('button', { name: 'Duplicate' })
		.click()
	await expect(page.locator('[data-readout="chose"]')).toHaveText('duplicate')
})

test('NestedOverlays: a menu and a select inside the sheet work and leave it open', async ({
	page,
}) => {
	await openStory(page, 'fluid-drawer--nested-overlays')
	await page.getByRole('button', { name: 'Edit' }).click()
	const sheet = page.getByRole('dialog', { name: 'Edit' })
	await rest(page)
	await sheet.getByRole('button', { name: 'Insert' }).click()
	await page.getByRole('menuitem', { name: 'Image' }).click()
	await expect(page.locator('[data-readout="picked"]')).toHaveText('image')
	await expect(sheet).toBeVisible()
	await sheet.getByRole('combobox', { name: 'Status' }).click()
	await page.keyboard.press('Escape')
	await expect(page.getByRole('listbox')).toBeHidden()
	await expect(sheet).toBeVisible()
})

test('composed from the layers: the same role, name, modality and dismissal as the pre-bound drawer', async ({
	page,
}) => {
	const errors = collectErrors(page)
	await openStory(page, 'fluid-drawer--composed-from-the-layers')
	for (const name of ['Composed', 'Pre-bound']) {
		const trigger = page.getByRole('button', { name, exact: true })
		await trigger.click()
		const sheet = page.getByRole('dialog', { name: `${name} drawer` })
		await expect(sheet).toBeVisible()
		await expect(sheet).toHaveAttribute('aria-modal', 'true')
		await expect(sheet).toHaveAccessibleDescription('Built from the layers.')
		await rest(page)
		expect(
			await page
				.locator(content)
				.evaluate((node) => getComputedStyle(node).borderTopLeftRadius),
		).toBe('24px')
		await page.keyboard.press('Escape')
		await expect(sheet).toBeHidden()
		await expect(trigger).toBeFocused()
		await waitGone(page, content)
	}
	expect(errors).toEqual([])
})

test.describe('on a small touch screen', () => {
	test.use({
		viewport: { width: 390, height: 844 },
		hasTouch: true,
		isMobile: true,
	})

	test('scroll-snap: scroll chains from the header and the handle allows vertical pan', async ({
		page,
	}) => {
		const errors = collectErrors(page)
		await openStory(page, 'fluid-drawer--scrollable')
		await page.getByRole('button', { name: 'Release notes' }).tap()
		const sheet = page.getByRole('dialog', { name: 'Release notes' })
		await expect(sheet).toBeVisible()
		await expect(page.locator(content)).toHaveAttribute(
			'data-driver',
			'scroll-snap',
		)
		await rest(page)
		await expect
			.poll(() =>
				page.locator(content).evaluate((node) => {
					const running = node
						.getAnimations()
						.filter(
							(animation) =>
								animation.playState === 'running' &&
								!(
									typeof ScrollTimeline !== 'undefined' &&
									animation.timeline instanceof ScrollTimeline
								),
						).length
					return {
						running,
						scrolled: (node.parentElement?.scrollTop ?? 0) > 0,
					}
				}),
			)
			.toEqual({ running: 0, scrolled: true })

		// The handle must not block vertical touch scrolling under scroll-snap.
		const handleTouchAction = await page
			.getByRole('button', { name: 'Resize' })
			.evaluate((node) => getComputedStyle(node).touchAction)
		expect(handleTouchAction).toBe('pan-y')

		// Scrolling over the header must chain to the outer viewport scroller
		// (blocked when drawer-content uses `overflow: hidden` with
		// `overscroll-behavior: contain`) and dismiss the sheet.
		const titleBox = (await sheet.getByRole('heading').boundingBox())!
		await page.mouse.move(
			titleBox.x + titleBox.width / 2,
			titleBox.y + titleBox.height / 2,
		)
		await page.mouse.wheel(0, -1000)
		await expect(sheet).toBeHidden()
		await waitGone(page, content)
		expect(errors).toEqual([])
	})
})
