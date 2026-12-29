import { test, expect } from '@playwright/test'

import { openStory } from './story'

// ImageViewer (patterns/effects/image-viewer) through
// stories/previews/image-viewer-preview.tsx; restored from 0b602f58^
// tests/image-viewer.spec.ts. The lightbox is UI SDK's modal Dialog.

const errors: string[] = []
test.beforeEach(({ page }) => {
	errors.length = 0
	page.on('pageerror', (error) => errors.push(error.message))
})
test.afterEach(() => expect(errors).toEqual([]))

const thumb = (page: import('@playwright/test').Page, name: string) =>
	page.getByRole('button', { name: `Open ${name}` })
// The stage picture is the dialog's only image; its parent is the stage and
// the stage's parent the area it may fill.
const stageImage = (page: import('@playwright/test').Page) =>
	page.getByRole('dialog').getByRole('img')
const stageOf = (page: import('@playwright/test').Page) =>
	stageImage(page).locator('..')
// While the viewer owns a picture its thumbnail is hidden.
const hiddenThumbs = (page: import('@playwright/test').Page) =>
	page
		.getByRole('list')
		.getByRole('button')
		.locator('img')
		.evaluateAll(
			(images) =>
				images.filter((image) => getComputedStyle(image).opacity === '0')
					.length,
		)

test('opens from a thumbnail into a labelled modal dialog with focus inside', async ({
	page,
}) => {
	await openStory(page, 'patterns-effects-image-viewer--basic')
	const trigger = thumb(page, 'Dune at dusk')
	await expect(trigger).toHaveAttribute('aria-haspopup', 'dialog')
	await trigger.click()
	const dialog = page.getByRole('dialog', { name: 'Landscape photographs' })
	await expect(dialog).toBeVisible()
	await expect(dialog).toHaveAttribute('aria-modal', 'true')
	await expect(stageImage(page)).toHaveAttribute('alt', 'Dune at dusk')
	await expect
		.poll(() =>
			page.evaluate(() =>
				document
					.querySelector('[role="dialog"]')
					?.contains(document.activeElement),
			),
		)
		.toBe(true)
	// The thumbnail's picture belongs to the viewer while it is open.
	await expect.poll(() => hiddenThumbs(page)).toBe(1)
	await expect(page.getByText('1 / 3')).toBeVisible()
})

test('the shared element settles on the stage and hands the thumbnail back', async ({
	page,
}) => {
	await openStory(page, 'patterns-effects-image-viewer--basic')
	await thumb(page, 'Dune at dusk').click()
	const stage = stageOf(page)
	await expect(stage).toBeVisible()
	// The enter spring ends with no leftover transform or clip.
	await expect
		.poll(() =>
			stage.evaluate((element) => [
				(element as HTMLElement).style.transform,
				(element as HTMLElement).style.clipPath,
			]),
		)
		.toEqual(['', ''])
	const box = (await stage.boundingBox())!
	// 1600 x 1000 picture keeps its aspect ratio on the stage.
	expect(box.width / box.height).toBeCloseTo(1.6, 1)
	await page.keyboard.press('Escape')
	await expect(page.getByRole('dialog')).toHaveCount(0)
	await expect.poll(() => hiddenThumbs(page)).toBe(0)
})

test('arrow keys and the buttons change the picture, clamped at the ends', async ({
	page,
}) => {
	await openStory(page, 'patterns-effects-image-viewer--basic')
	await thumb(page, 'Dune at dusk').click()
	await expect(stageImage(page)).toHaveAttribute('alt', 'Dune at dusk')
	await page.keyboard.press('ArrowRight')
	await expect(stageImage(page)).toHaveAttribute('alt', 'Alpine lake')
	await expect(page.getByText('2 / 3')).toBeVisible()
	await page.getByRole('button', { name: 'Next image' }).click()
	await expect(stageImage(page)).toHaveAttribute('alt', 'Quiet harbor')
	await expect(
		page.getByRole('button', { name: 'Next image' }),
	).toHaveAttribute('aria-disabled', 'true')
	await page.keyboard.press('ArrowRight')
	await expect(stageImage(page)).toHaveAttribute('alt', 'Quiet harbor')
	await page.keyboard.press('ArrowLeft')
	await expect(stageImage(page)).toHaveAttribute('alt', 'Alpine lake')
})

test('Escape closes and focus returns to the thumbnail of the shown picture', async ({
	page,
}) => {
	await openStory(page, 'patterns-effects-image-viewer--basic')
	await thumb(page, 'Dune at dusk').click()
	// Keys reach the viewer once focus is inside it.
	await expect
		.poll(() =>
			page.evaluate(() =>
				document
					.querySelector('[role="dialog"]')
					?.contains(document.activeElement),
			),
		)
		.toBe(true)
	await page.keyboard.press('ArrowRight')
	await expect(stageImage(page)).toHaveAttribute('alt', 'Alpine lake')
	await page.keyboard.press('Escape')
	await expect(page.getByRole('dialog')).toHaveCount(0)
	await expect(thumb(page, 'Alpine lake')).toBeFocused()
	await expect(thumb(page, 'Alpine lake')).toHaveAttribute(
		'aria-expanded',
		'false',
	)
})

test('the close button and a tap on the empty area dismiss', async ({
	page,
}) => {
	await openStory(page, 'patterns-effects-image-viewer--basic')
	await thumb(page, 'Dune at dusk').click()
	await page.getByRole('button', { name: 'Close' }).click()
	await expect(page.getByRole('dialog')).toHaveCount(0)
	await expect(thumb(page, 'Dune at dusk')).toBeFocused()
	await thumb(page, 'Dune at dusk').click()
	await expect(page.getByRole('dialog')).toBeVisible()
	await page.mouse.click(6, 300)
	await expect(page.getByRole('dialog')).toHaveCount(0)
})

test('focus stays trapped in the dialog', async ({ page }) => {
	await openStory(page, 'patterns-effects-image-viewer--basic')
	await thumb(page, 'Dune at dusk').click()
	await expect(page.getByRole('dialog')).toBeVisible()
	for (let press = 0; press < 8; press++) {
		await page.keyboard.press('Tab')
		const inside = await page.evaluate(() =>
			document
				.querySelector('[role="dialog"]')
				?.contains(document.activeElement),
		)
		expect(inside).toBe(true)
	}
})

test('a single picture shows no counter or arrows', async ({ page }) => {
	await openStory(page, 'patterns-effects-image-viewer--single-image')
	await thumb(page, 'Dune at dusk').click()
	await expect(page.getByRole('dialog')).toBeVisible()
	await expect(page.getByRole('button', { name: 'Next image' })).toHaveCount(0)
	await expect(page.getByText('01 / Dune at dusk')).toBeVisible()
	await expect(page.getByText(/^\d+ \/ \d+$/)).toHaveCount(0)
	await page.keyboard.press('ArrowRight')
	await expect(stageImage(page)).toHaveAttribute('alt', 'Dune at dusk')
})

test('zoom buttons, keys and wheel zoom; arrows pan while zoomed; Escape still closes', async ({
	page,
}) => {
	await openStory(page, 'patterns-effects-image-viewer--zoom')
	await expect(page.getByRole('dialog')).toBeVisible()
	const image = stageImage(page)
	const scale = () =>
		image.evaluate((element) => {
			const match = /scale\(([\d.]+)\)/.exec(
				(element as HTMLElement).style.transform,
			)
			return match ? Number(match[1]) : 1
		})
	await expect.poll(scale).toBe(1)
	await expect(page.getByRole('button', { name: 'Zoom out' })).toHaveAttribute(
		'aria-disabled',
		'true',
	)
	await page.getByRole('button', { name: 'Zoom in' }).click()
	await expect.poll(scale).toBeCloseTo(2, 1)
	await expect(page.getByRole('button', { name: 'Zoom out' })).toHaveAttribute(
		'aria-disabled',
		'false',
	)
	await page.keyboard.press('+')
	await expect.poll(scale).toBeCloseTo(4, 1)
	await expect(page.getByRole('button', { name: 'Zoom in' })).toHaveAttribute(
		'aria-disabled',
		'true',
	)
	const translate = () =>
		image.evaluate((element) => (element as HTMLElement).style.transform)
	const before = await translate()
	await page.keyboard.press('ArrowRight')
	// Zoomed arrows pan; they do not change the picture.
	expect(await translate()).not.toBe(before)
	await expect(image).toHaveAttribute('alt', 'Dune at dusk')
	await page.keyboard.press('0')
	await expect.poll(scale).toBeCloseTo(1, 1)
	// Wheel zooms about the cursor.
	await page.mouse.move(640, 400)
	await page.mouse.wheel(0, -400)
	await expect.poll(scale).toBeGreaterThan(1.5)
	await page.keyboard.press('Escape')
	await expect(page.getByRole('dialog')).toHaveCount(0)
})

test('a horizontal swipe moves to the next picture; a short drag springs back', async ({
	page,
}) => {
	await openStory(page, 'patterns-effects-image-viewer--basic')
	await thumb(page, 'Dune at dusk').click()
	await expect(stageImage(page)).toHaveAttribute('alt', 'Dune at dusk')
	const area = (await stageOf(page).locator('..').boundingBox())!
	const y = area.y + area.height / 2
	const x = area.x + area.width / 2
	await page.mouse.move(x, y)
	await page.mouse.down()
	await page.mouse.move(x + 20, y, { steps: 3 })
	await page.mouse.up()
	await expect(stageImage(page)).toHaveAttribute('alt', 'Dune at dusk')
	await page.mouse.move(x, y)
	await page.mouse.down()
	await page.mouse.move(x - 180, y, { steps: 6 })
	await page.mouse.up()
	await expect(stageImage(page)).toHaveAttribute('alt', 'Alpine lake')
})

test('reduced motion skips the thumbnail flight but behaves the same', async ({
	page,
}) => {
	await page.emulateMedia({ reducedMotion: 'reduce' })
	await openStory(page, 'patterns-effects-image-viewer--basic')
	await thumb(page, 'Dune at dusk').click()
	const stage = stageOf(page)
	await expect(stage).toBeVisible()
	await expect(stage).toHaveCSS('transform', 'none')
	await page.keyboard.press('ArrowRight')
	await expect(stageImage(page)).toHaveAttribute('alt', 'Alpine lake')
	await page.keyboard.press('Escape')
	await expect(page.getByRole('dialog')).toHaveCount(0)
	await expect(thumb(page, 'Alpine lake')).toBeFocused()
})

test('works in dark mode with the same structure', async ({ page }) => {
	await openStory(page, 'patterns-effects-image-viewer--gallery', {
		theme: 'dark',
	})
	await thumb(page, 'Night market').click()
	await expect(page.getByRole('dialog')).toBeVisible()
	await expect(page.getByText('5 / 6')).toBeVisible()
})

test('a click on the picture keeps the viewer open; a double click zooms', async ({
	page,
}) => {
	await openStory(page, 'patterns-effects-image-viewer--basic')
	await thumb(page, 'Dune at dusk').click()
	const image = stageImage(page)
	await expect(image).toBeVisible()
	await page.waitForTimeout(600)
	await image.click()
	await page.waitForTimeout(400)
	await expect(page.getByRole('dialog')).toBeVisible()
	await image.dblclick()
	await expect
		.poll(() =>
			image.evaluate((element) => {
				const match = /scale\(([\d.]+)\)/.exec(
					(element as HTMLElement).style.transform,
				)
				return match ? Number(match[1]) : 1
			}),
		)
		.toBeGreaterThan(1.5)
	await page.keyboard.press('Escape')
	await expect(page.getByRole('dialog')).toHaveCount(0)
})

test('a picture changed mid-entrance and a quick reopen both come to rest', async ({
	page,
}) => {
	await openStory(page, 'patterns-effects-image-viewer--basic')
	await thumb(page, 'Dune at dusk').click()
	await page.keyboard.press('ArrowRight')
	await expect(stageImage(page)).toHaveAttribute('alt', 'Alpine lake')
	const stage = stageImage(page).locator('..')
	await expect
		.poll(() =>
			stage.evaluate((element) => [
				(element as HTMLElement).style.transform,
				(element as HTMLElement).style.clipPath,
			]),
		)
		.toEqual(['', ''])
	await expect(page.getByRole('button', { name: 'Next image' })).toHaveCSS(
		'opacity',
		'1',
	)
	await page.keyboard.press('Escape')
	await page.waitForTimeout(60)
	await thumb(page, 'Alpine lake').click()
	await expect(page.getByRole('dialog')).toBeVisible()
	await expect
		.poll(() =>
			page
				.getByRole('button', { name: 'Next image' })
				.evaluate((element) => getComputedStyle(element).opacity),
		)
		.toBe('1')
})
