import { expect, test, type Page } from '@playwright/test'

import { detachedElements, skipOnDevServer } from './leaks'
import { collectErrors, openStory, switchStory } from './story'

// The Carousel on UI SDK (docs/ui-sdk-migration/components/carousel.md): what
// a user and assistive technology observe, against UI SDK's contract.
// Keyboard, focus and ARIA scenarios as data are in
// tests/conformance/carousel.contract.ts.

async function open(page: Page, id: string) {
	const errors = collectErrors(page)
	await openStory(page, `fluid-carousel--${id}`)
	return errors
}

/** A slide; one out of view is inert, so out of the accessibility tree. */
const slide = (page: Page, of: number, n: number) =>
	page.getByRole('group', { name: `${n} of ${of}`, includeHidden: true })

test('semantics: a named region of slides, the dots a tablist wired to the pages', async ({
	page,
}) => {
	const errors = await open(page, 'default')
	const region = page.getByRole('region', { name: 'Photos' })
	await expect(region.getByRole('group', { includeHidden: true })).toHaveCount(
		5,
	)
	await expect(region.getByRole('group')).toHaveCount(1)
	await expect(slide(page, 5, 1)).toHaveText('Dunes')
	// Slides out of view are inert.
	await expect(slide(page, 5, 2)).toHaveAttribute('inert', '')
	const dots = page.getByRole('tablist', { name: 'Choose a page' })
	await expect(dots.getByRole('tab')).toHaveCount(5)
	await expect(dots.getByRole('tab', { name: 'Page 1' })).toHaveAttribute(
		'aria-selected',
		'true',
	)
	expect(errors).toEqual([])
})

test('Previous and Next page through and are aria-disabled at the ends, still focusable', async ({
	page,
}) => {
	const errors = await open(page, 'default')
	const previous = page.getByRole('button', { name: 'Previous slide' })
	const next = page.getByRole('button', { name: 'Next slide' })
	await expect(previous).toHaveAttribute('aria-disabled', 'true')
	for (let i = 2; i <= 5; i++) {
		await next.click()
		await expect(page.locator('[data-readout="page"]')).toHaveText(String(i))
	}
	await expect(next).toHaveAttribute('aria-disabled', 'true')
	await next.focus()
	await expect(next).toBeFocused()
	await expect(slide(page, 5, 5)).not.toHaveAttribute('inert', '')
	await previous.click()
	await expect(page.locator('[data-readout="page"]')).toHaveText('4')
	expect(errors).toEqual([])
})

test('the dots: a click and the arrow keys choose a page; the current one stretches', async ({
	page,
}) => {
	const errors = await open(page, 'default')
	const dots = page.getByRole('tablist', { name: 'Choose a page' })
	const width = (name: string) =>
		dots
			.getByRole('tab', { name })
			.evaluate((el) => el.getBoundingClientRect().width)
	expect(await width('Page 1')).toBeGreaterThan(await width('Page 2'))
	await dots.getByRole('tab', { name: 'Page 3' }).click()
	await expect(page.locator('[data-readout="page"]')).toHaveText('3')
	await expect(dots.getByRole('tab', { name: 'Page 3' })).toBeFocused()
	await page.keyboard.press('ArrowRight')
	await expect(page.locator('[data-readout="page"]')).toHaveText('4')
	await expect(dots.getByRole('tab', { name: 'Page 4' })).toHaveAttribute(
		'aria-selected',
		'true',
	)
	// Both read per poll: Page 1 is still narrowing from the click on Page 3.
	await expect
		.poll(async () => (await width('Page 4')) - (await width('Page 1')))
		.toBeGreaterThan(0)
	expect(errors).toEqual([])
})

test('the dots: a 6px dot in an 18px round hit area, the current one a 24px pill', async ({
	page,
}) => {
	const errors = await open(page, 'default')
	const dots = page.getByRole('tablist', { name: 'Choose a page' })
	const box = (name: string) =>
		dots.getByRole('tab', { name }).evaluate((el) => {
			const hit = el.getBoundingClientRect()
			const dot = el.firstElementChild!.getBoundingClientRect()
			return { w: hit.width, h: hit.height, dotW: dot.width, dotH: dot.height }
		})
	await expect
		.poll(() => box('Page 2'))
		.toEqual({ w: 18, h: 18, dotW: 6, dotH: 6 })
	await expect
		.poll(() => box('Page 1'))
		.toEqual({ w: 36, h: 18, dotW: 24, dotH: 6 })
	// No gap: the hit areas touch, so two dots sit 12px apart.
	const [a, b] = await dots
		.getByRole('tab')
		.evaluateAll((tabs) =>
			tabs
				.slice(1, 3)
				.map((tab) => tab.firstElementChild!.getBoundingClientRect()),
		)
	expect(b!.left - a!.right).toBe(12)
	expect(errors).toEqual([])
})

test('the arrow keys in the viewport step the pages', async ({ page }) => {
	const errors = await open(page, 'default')
	await page
		.getByRole('region', { name: 'Photos' })
		.locator('[data-slot="carousel-viewport"]')
		.focus()
	await page.keyboard.press('ArrowRight')
	await expect(page.locator('[data-readout="page"]')).toHaveText('2')
	expect(errors).toEqual([])
})

test('two slides a view: one dot per page, two slides in view', async ({
	page,
}) => {
	const errors = await open(page, 'two-per-page')
	await expect(page.getByRole('tab')).toHaveCount(3)
	await expect(slide(page, 5, 1)).not.toHaveAttribute('inert', '')
	await expect(slide(page, 5, 2)).not.toHaveAttribute('inert', '')
	await expect(slide(page, 5, 3)).toHaveAttribute('inert', '')
	await page.getByRole('button', { name: 'Next slide' }).click()
	await expect(slide(page, 5, 3)).not.toHaveAttribute('inert', '')
	expect(errors).toEqual([])
})

test('loop: Next on the last page returns to the first; neither step is disabled', async ({
	page,
}) => {
	const errors = await open(page, 'loop')
	const previous = page.getByRole('button', { name: 'Previous slide' })
	await expect(previous).not.toHaveAttribute('aria-disabled', 'true')
	await previous.click()
	await expect(page.locator('[data-readout="page"]')).toHaveText('5')
	await page.getByRole('button', { name: 'Next slide' }).click()
	await expect(page.locator('[data-readout="page"]')).toHaveText('1')
	expect(errors).toEqual([])
})

test('autoplay advances, holds while hovered, and the toggle stops it', async ({
	page,
}) => {
	const errors = await open(page, 'autoplay')
	const dots = page.getByRole('tablist', { name: 'Choose a slide' })
	const current = () =>
		dots.locator('[aria-selected="true"]').getAttribute('aria-label')
	const toggle = page.getByRole('button', { name: 'Stop rotation' })
	await expect(toggle).toBeVisible()
	await expect.poll(current, { timeout: 4000 }).toBe('Page 2')
	// Hover holds the rotation.
	await page
		.getByRole('region', { name: 'Featured' })
		.locator('[data-slot="carousel-viewport"]')
		.hover()
	const held = await current()
	await page.waitForTimeout(2000)
	expect(await current()).toBe(held)
	await page.mouse.move(0, 0)
	await expect.poll(current, { timeout: 4000 }).not.toBe(held)
	await toggle.click()
	await expect(
		page.getByRole('button', { name: 'Start rotation' }),
	).toBeVisible()
	await expect(page.locator('[data-readout="playing"]')).toHaveText(/^stopped:/)
	const stopped = await current()
	await page.waitForTimeout(2000)
	expect(await current()).toBe(stopped)
	expect(errors).toEqual([])
})

test('autoplay does not run under reduced motion', async ({ page }) => {
	await page.emulateMedia({ reducedMotion: 'reduce' })
	const errors = await open(page, 'autoplay')
	const dots = page.getByRole('tablist', { name: 'Choose a slide' })
	await page.waitForTimeout(2500)
	await expect(dots.getByRole('tab', { name: 'Page 1' })).toHaveAttribute(
		'aria-selected',
		'true',
	)
	expect(errors).toEqual([])
})

test('controller: a step and a jump from outside the carousel', async ({
	page,
}) => {
	const errors = await open(page, 'controller')
	await page.getByRole('button', { name: 'Next photo' }).click()
	await expect(slide(page, 5, 2)).not.toHaveAttribute('inert', '')
	await page.getByRole('button', { name: 'Go to Canyon' }).click()
	await expect(slide(page, 5, 4)).not.toHaveAttribute('inert', '')
	await expect(slide(page, 5, 4)).toHaveText('Canyon')
	expect(errors).toEqual([])
})

test('composed from the layers: the same region, slides and step as the pre-bound carousel', async ({
	page,
}) => {
	const errors = await open(page, 'composed-from-the-layers')
	for (const name of ['Composed slides', 'Pre-bound slides']) {
		const region = page.getByRole('region', { name })
		await expect(
			region.getByRole('group', { includeHidden: true }),
		).toHaveCount(3)
		const first = region.getByRole('group', {
			name: '1 of 3',
			includeHidden: true,
		})
		const second = region.getByRole('group', {
			name: '2 of 3',
			includeHidden: true,
		})
		await expect(second).toHaveAttribute('inert', '')
		await region.getByRole('button', { name: 'Next slide' }).click()
		await expect(second).not.toHaveAttribute('inert', '')
		await expect(first).toHaveAttribute('inert', '')
	}
	expect(errors).toEqual([])
})

test('leak: an unmounted autoplaying carousel leaves no detached parts', async ({
	page,
}) => {
	await openStory(page, 'fluid-carousel--autoplay')
	await skipOnDevServer(page)
	await page.getByRole('tab', { name: 'Page 3' }).click()
	await switchStory(page, 'fluid-button--variants')
	await page.waitForFunction(
		() => !document.querySelector('[data-slot^="carousel"]'),
	)
	await expect
		.poll(() => detachedElements(page, '[data-slot^="carousel"]'), {
			intervals: [100, 250, 500, 1000],
		})
		.toBe(0)
})
