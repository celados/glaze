import type { Locator, Page } from '@playwright/test'

import { expect, test } from '@playwright/test'

import { detachedElements, skipOnDevServer } from './leaks'
import { collectErrors, openStory, switchStory } from './story'

// Marquee (style-only, `stylex/marquee`): a named region, one copy hidden and
// inert, a running loop that pauses on hover and focus, the reverse, vertical
// and paused looks, reduced motion and unmounting.

const story = (name: string) => `fluid-marquee--${name}`

async function open(page: Page, name: string) {
	const errors = collectErrors(page)
	await openStory(page, story(name))
	return () => expect(errors).toEqual([])
}

// Style-only, no slot attributes: the track is the region's child, the copies its.
const track = (page: Page) => page.getByRole('region').locator(':scope > div')
const css = (target: Locator, property: string) =>
	target.evaluate(
		(node, name) => getComputedStyle(node).getPropertyValue(name),
		property,
	)
/** The track's translation along x (or y), in px. */
const offset = (page: Page, axis: 'x' | 'y' = 'x') =>
	track(page).evaluate((node, axis) => {
		const m = new DOMMatrix(getComputedStyle(node).transform)
		return axis === 'x' ? m.m41 : m.m42
	}, axis)

test('a named region; the copy is hidden from assistive technology and inert', async ({
	page,
}) => {
	const done = await open(page, 'default')
	const region = page.getByRole('region', { name: 'Customers' })
	await expect(region).toBeVisible()
	const copies = track(page).locator(':scope > div')
	await expect(copies).toHaveCount(2)
	await expect(copies.nth(1)).toHaveAttribute('aria-hidden', 'true')
	await expect(copies.nth(1)).toHaveAttribute('inert', '')
	// One link in the tree and one tab stop: the copy's link is inert.
	await expect(region.getByRole('link', { name: 'All customers' })).toHaveCount(
		1,
	)
	await region.getByRole('link', { name: 'All customers' }).focus()
	await page.keyboard.press('Tab')
	await expect(copies.nth(1).locator(':focus')).toHaveCount(0)
	done()
})

test('the content scrolls toward the start, by exactly one copy per loop', async ({
	page,
}) => {
	const done = await open(page, 'default')
	expect(await css(track(page), 'animation-play-state')).toBe('running')
	const first = await offset(page)
	await expect.poll(() => offset(page)).toBeLessThan(first - 2)
	// Two equal copies: half the track is one copy.
	const [width, copy] = await track(page).evaluate((node) => [
		node.getBoundingClientRect().width,
		node.firstElementChild!.getBoundingClientRect().width,
	])
	expect(copy * 2).toBeCloseTo(width, 0)
	done()
})

test('it pauses on hover and on focus inside, and resumes on leave', async ({
	page,
}) => {
	const done = await open(page, 'default')
	const region = page.getByRole('region', { name: 'Customers' })
	await region.hover()
	await expect
		.poll(() => css(track(page), 'animation-play-state'))
		.toBe('paused')
	await page.mouse.move(0, 0)
	await expect
		.poll(() => css(track(page), 'animation-play-state'))
		.toBe('running')
	await region.getByRole('link', { name: 'All customers' }).focus()
	await expect
		.poll(() => css(track(page), 'animation-play-state'))
		.toBe('paused')
	await page.evaluate(() => (document.activeElement as HTMLElement).blur())
	await expect
		.poll(() => css(track(page), 'animation-play-state'))
		.toBe('running')
	done()
})

test('reverse runs backward, vertical moves up, paused holds still, keeps-running ignores hover', async ({
	page,
}) => {
	let done = await open(page, 'reverse')
	expect(await css(track(page), 'animation-direction')).toBe('reverse')
	done()
	done = await open(page, 'vertical')
	const top = await offset(page, 'y')
	await expect.poll(() => offset(page, 'y')).toBeLessThan(top - 2)
	expect(await offset(page, 'x')).toBe(0)
	done()
	done = await open(page, 'paused')
	expect(await css(track(page), 'animation-play-state')).toBe('paused')
	done()
	done = await open(page, 'keeps-running')
	await page.getByRole('region', { name: 'Customers' }).hover()
	expect(await css(track(page), 'animation-play-state')).toBe('running')
	done()
})

test('reduced motion holds the content still', async ({ page }) => {
	await page.emulateMedia({ reducedMotion: 'reduce' })
	const done = await open(page, 'default')
	expect(await css(track(page), 'animation-name')).toBe('none')
	expect(await offset(page)).toBe(0)
	done()
})

test('an unmounted marquee leaves nothing behind', async ({ page }) => {
	const done = await open(page, 'default')
	await skipOnDevServer(page)
	await switchStory(page, 'fluid-button--variants')
	await page.waitForFunction(
		() => !document.querySelector('[aria-label="Customers"]'),
	)
	await expect
		.poll(() => detachedElements(page, '[aria-label="Customers"]'))
		.toBe(0)
	done()
})
