import { expect, test, type Page } from '@playwright/test'

import { collectErrors, openStory } from './story'

// The Lightbox primitive (ported from ramka, docs/provenance.md) in the
// ramka.dev landing demo: what a user and assistive technology observe.

const dialog = (page: Page) =>
	page.getByRole('dialog', { name: 'ramka demo gallery' })
/** A wall tile, named by its photo. */
const tile = (page: Page, name: string | RegExp) =>
	page.getByRole('button', { name })
/** The caption under the photo on view. */
const caption = (page: Page, text: string) =>
	dialog(page).getByText(text, { exact: true })
/** Zoom out is enabled only while the photo is zoomed in. */
const zoomedIn = (page: Page) =>
	dialog(page).getByRole('button', { name: 'Zoom out' })

/** The open morph has landed: input is guarded while a view transition runs. */
const settled = (page: Page) =>
	page.waitForFunction(() =>
		document
			.getAnimations()
			.every(
				(a) =>
					!(a.effect as KeyframeEffect | null)?.pseudoElement?.startsWith(
						'::view-transition',
					),
			),
	)

const meadow = 'Person standing in a sunlit meadow at golden hour'
const seashells = 'Seashells scattered along the shoreline'
const clouds = 'Airplane crossing a purple sky above the clouds'
const weddingCar = 'Bride seen through the windows of a vintage car'

async function open(page: Page) {
	const errors = collectErrors(page)
	await openStory(page, 'components-lightbox--landing')
	await expect(tile(page, meadow)).toBeVisible()
	return errors
}

test('a tile opens the viewer at its photo, a modal dialog with tabs for thumbnails', async ({
	page,
}) => {
	const errors = await open(page)
	await expect(tile(page, seashells)).toHaveAttribute('aria-haspopup', 'dialog')
	await tile(page, seashells).click()
	await expect(dialog(page)).toHaveAttribute('aria-modal', 'true')
	await expect(caption(page, 'Seashells on the shore')).toBeVisible()
	const tabs = page
		.getByRole('tablist', { name: 'Photo thumbnails' })
		.getByRole('tab')
	await expect(tabs).toHaveCount(14)
	await expect(tabs.nth(1)).toHaveAttribute('aria-selected', 'true')
	// The page under the modal does not scroll.
	expect(
		await page.evaluate(() => document.documentElement.style.overflow),
	).toBe('hidden')
	expect(errors).toEqual([])
})

test('arrows and thumbnails move through the gallery; Escape returns focus to the tile', async ({
	page,
}) => {
	const errors = await open(page)
	await tile(page, seashells).click()
	await expect(caption(page, 'Seashells on the shore')).toBeVisible()
	await page.keyboard.press('ArrowRight')
	await expect(caption(page, 'Beach walk, kid in tow')).toBeVisible()
	await page.getByRole('tab').nth(8).click()
	await expect(caption(page, 'Through the wedding car window')).toBeVisible()
	await page.keyboard.press('Escape')
	await expect(dialog(page)).toHaveCount(0)
	// The close lands on the active photo's tile.
	await expect(tile(page, weddingCar)).toBeFocused()
	expect(
		await page.evaluate(() => document.documentElement.style.overflow),
	).toBe('')
	expect(errors).toEqual([])
})

test('zoom: the toolbar and double-click zoom the active photo', async ({
	page,
}) => {
	const errors = await open(page)
	await tile(page, meadow).click()
	await expect(caption(page, 'Golden hour in the meadow')).toBeVisible()
	await expect(zoomedIn(page)).toBeDisabled()
	await dialog(page).getByRole('button', { name: 'Zoom in' }).click()
	await expect(zoomedIn(page)).toBeEnabled()
	await zoomedIn(page).click()
	await expect(zoomedIn(page)).toBeDisabled()
	const box = (await dialog(page).boundingBox())!
	await page.mouse.dblclick(box.width / 2, box.height / 2 - 60)
	await expect(zoomedIn(page)).toBeEnabled()
	expect(errors).toEqual([])
})

/** One wheel stream over the photo, with the deltas a real device reports. */
const wheelStream = (
	page: Page,
	event: { deltaY: number; wheelDeltaY: number },
	count: number,
) =>
	dialog(page).evaluate(
		async (el, { event, count }) => {
			for (let i = 0; i < count; i++) {
				const wheel = new WheelEvent('wheel', {
					bubbles: true,
					cancelable: true,
					deltaY: event.deltaY,
				})
				// `WheelEventInit` has no `wheelDelta`.
				Object.defineProperty(wheel, 'wheelDeltaY', {
					value: event.wheelDeltaY,
				})
				el.dispatchEvent(wheel)
				await new Promise((resolve) => setTimeout(resolve, 16))
			}
		},
		{ event, count },
	)

for (const [device, event] of [
	['Chrome on Windows', { deltaY: 100, wheelDeltaY: -120 }],
	['Chrome on macOS', { deltaY: 4.000244140625, wheelDeltaY: -120 }],
	['Safari', { deltaY: 28.00048828125, wheelDeltaY: -84 }],
] as const) {
	test(`a mouse wheel notch turns one photo: ${device}`, async ({ page }) => {
		const errors = await open(page)
		await tile(page, meadow).click()
		await expect(caption(page, 'Golden hour in the meadow')).toBeVisible()
		await settled(page)
		await wheelStream(page, event, 1)
		await expect(caption(page, 'Seashells on the shore')).toBeVisible()
		// The next notch of the same turn, after the glide has landed.
		await page.waitForTimeout(700)
		await wheelStream(page, event, 1)
		await expect(caption(page, 'Beach walk, kid in tow')).toBeVisible()
		expect(errors).toEqual([])
	})
}

test('the mouse wheel pages back, and stops at the first photo without closing', async ({
	page,
}) => {
	const errors = await open(page)
	await tile(page, seashells).click()
	await expect(caption(page, 'Seashells on the shore')).toBeVisible()
	await settled(page)
	const box = (await dialog(page).boundingBox())!
	await page.mouse.move(box.width / 2, box.height / 2 - 60)
	// Chrome's own event: 120px and a `wheelDelta` of 120, one notch.
	await page.mouse.wheel(0, -120)
	await expect(caption(page, 'Golden hour in the meadow')).toBeVisible()
	await page.waitForTimeout(700)
	for (let i = 0; i < 8; i++) await page.mouse.wheel(0, -120)
	await page.waitForTimeout(300)
	await expect(caption(page, 'Golden hour in the meadow')).toBeVisible()
	await page.mouse.wheel(0, 120)
	await expect(caption(page, 'Seashells on the shore')).toBeVisible()
	expect(errors).toEqual([])
})

test('zoomed in, the mouse wheel does not page', async ({ page }) => {
	const errors = await open(page)
	await tile(page, meadow).click()
	await expect(caption(page, 'Golden hour in the meadow')).toBeVisible()
	await settled(page)
	await dialog(page).getByRole('button', { name: 'Zoom in' }).click()
	await expect(zoomedIn(page)).toBeEnabled()
	const box = (await dialog(page).boundingBox())!
	await page.mouse.move(box.width / 2, box.height / 2 - 60)
	await page.mouse.wheel(0, 120)
	await page.waitForTimeout(700)
	await zoomedIn(page).click()
	await expect(zoomedIn(page)).toBeDisabled()
	await expect(caption(page, 'Golden hour in the meadow')).toBeVisible()
	expect(errors).toEqual([])
})

test('a two-finger trackpad swipe down or up dismisses', async ({ page }) => {
	const errors = await open(page)
	for (const deltaY of [-12, 12]) {
		await tile(page, meadow).click()
		await expect(caption(page, 'Golden hour in the meadow')).toBeVisible()
		await settled(page)
		await wheelStream(page, { deltaY, wheelDeltaY: -deltaY * 3 }, 20)
		await expect(dialog(page)).toHaveCount(0)
		await settled(page)
	}
	expect(errors).toEqual([])
})

test('without View Transitions the CSS fallback opens and closes, releasing the page', async ({
	page,
}) => {
	// Browsers without the API (and low-end devices) take the fallback path; the
	// strip's scroll-linked animation must not hold the close open.
	await page.addInitScript(() => {
		Reflect.deleteProperty(Document.prototype, 'startViewTransition')
	})
	const errors = await open(page)
	await tile(page, clouds).click()
	await expect(caption(page, 'Above the clouds at dusk')).toBeVisible()
	await page.getByRole('button', { name: /Switch to/ }).click()
	await page.keyboard.press('Escape')
	await expect(dialog(page)).toHaveCount(0)
	expect(
		await page.evaluate(() => document.documentElement.style.overflow),
	).toBe('')
	await expect(tile(page, clouds)).toBeFocused()
	expect(errors).toEqual([])
})

test.describe('touch', () => {
	test.use({
		viewport: { width: 390, height: 844 },
		hasTouch: true,
		isMobile: true,
	})

	test('a swipe changes the photo and a pull down dismisses', async ({
		page,
	}) => {
		const errors = await open(page)
		await tile(page, meadow).tap()
		await expect(caption(page, 'Golden hour in the meadow')).toBeVisible()
		await settled(page)
		const cdp = await page.context().newCDPSession(page)
		const touch = (
			type: 'touchStart' | 'touchMove' | 'touchEnd',
			points: [number, number][],
		) =>
			cdp.send('Input.dispatchTouchEvent', {
				type,
				touchPoints: points.map(([x, y], id) => ({ x, y, id })),
			})
		// A finger's swipe as touch events: Chrome on Linux does not scroll for
		// `Input.synthesizeScrollGesture` with a touch source.
		await touch('touchStart', [[300, 420]])
		for (let i = 1; i <= 12; i++) {
			await touch('touchMove', [[300 - i * 22, 420]])
			await page.waitForTimeout(16)
		}
		await touch('touchEnd', [])
		await expect(caption(page, 'Seashells on the shore')).toBeVisible()
		// A pull never starts while the swipe's scroll is still settling.
		await page.waitForTimeout(600)
		await touch('touchStart', [[195, 380]])
		for (let i = 1; i <= 14; i++) {
			await touch('touchMove', [[195 + i, 380 + i * 18]])
			await page.waitForTimeout(16)
		}
		await touch('touchEnd', [])
		await expect(dialog(page)).toHaveCount(0)
		expect(errors).toEqual([])
	})
})
