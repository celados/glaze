import { expect, type Locator, type Page, test } from '@playwright/test'

import { nativeScrollbars, SCROLLBAR_LAUNCH } from '../native-scrollbars'
import { collectErrors, openStory, switchStory } from './story'

// The Toc is FF's TableOfContents (docs/fluid-port/toc.md): a rail of bars
// that opens into a magnified list. Scenarios:
// - a mouse resting on the rail opens it after 100ms around the pointed row; leaving closes it after 150ms
// - a pick scrolls the pane to the heading's landing line, marks it current and closes the list
// - the reader taking a pick's scroll over (a wheel) hands the mark back to the spy
// - keyboard: Tab opens it, arrows move along the rows, Enter hands focus to the heading, Escape closes
// - the scroll spy and the mark follow the pane; at the end of the scroll the last section is current
// - a long list: the rail is cut to the view, the open list in a ScrollArea, no native scrollbar
// - a tap opens the closed rail; a press outside closes it
// - reduced motion: the list fades in place, no magnification
// - a controlled activeId wins over the scroll
// - a cut label shows whole in a tooltip, also on the row keyboard focus opened the rail on
// - a scaled stage: the pointed row is the one lit
// - unmount leaves nothing behind

// Scrollbars take a gutter, so a native one would show (tests/native-scrollbars.ts).
test.use({ launchOptions: SCROLLBAR_LAUNCH })

const rail = (page: Page) => page.locator('nav[data-slot="toc"]').first()
const isOpen = (nav: Locator) =>
	nav.evaluate((element) => element.hasAttribute('data-open'))
const lit = (nav: Locator) =>
	nav.evaluate(
		(element) =>
			element.querySelector('[data-fluid-hover-active]')?.textContent ?? null,
	)
/** A root variable of the rail, as a number. */
const cssVar = (nav: Locator, name: string) =>
	nav.evaluate(
		(element, name) => Number.parseFloat(element.style.getPropertyValue(name)),
		name,
	)

/** Puts the mouse on bar `index` of a closed rail (bars sit `pitch` px apart). */
async function pointAt(page: Page, nav: Locator, index: number, pitch = 10) {
	const box = (await nav.boundingBox())!
	await page.mouse.move(
		box.x + box.width / 2,
		box.y + index * pitch + pitch / 2,
		{ steps: 2 },
	)
}

test('a resting mouse opens the rail after 100ms around the pointed row; leaving closes it after 150ms', async ({
	page,
}) => {
	const errors = collectErrors(page)
	await openStory(page, 'fluid-toc--default')
	const nav = rail(page)
	await expect(nav).toHaveAttribute('aria-label', 'Table of contents')
	await expect(nav.getByRole('link')).toHaveCount(8)
	await expect(
		nav.getByRole('link', { name: 'Springs, not durations' }),
	).toHaveAttribute('aria-current', 'location')

	await page.mouse.move(0, 0)
	await pointAt(page, nav, 3)
	await page.waitForTimeout(40)
	expect(await isOpen(nav)).toBe(false)
	await expect.poll(() => isOpen(nav)).toBe(true)
	await expect.poll(() => lit(nav)).toContain('Weight without reflow')
	// The list is whole and the bars gone once it settles.
	await expect.poll(() => cssVar(nav, '--toc-spread')).toBeCloseTo(1, 2)
	await expect.poll(() => cssVar(nav, '--toc-bars')).toBeCloseTo(0, 2)
	// The pointed row opens where the pointer is.
	const row = (await nav
		.getByRole('link', { name: 'Weight without reflow' })
		.boundingBox())!
	const box = (await nav.boundingBox())!
	expect(Math.abs(row.y + row.height / 2 - (box.y + 35))).toBeLessThan(
		row.height / 2,
	)

	await page.mouse.move(800, 600)
	await page.waitForTimeout(60)
	expect(await isOpen(nav)).toBe(true)
	await expect.poll(() => isOpen(nav)).toBe(false)
	expect(errors).toEqual([])
})

test('a pick scrolls the pane to the landing line, marks the section and closes the list', async ({
	page,
}) => {
	const errors = collectErrors(page)
	await openStory(page, 'fluid-toc--default')
	const nav = rail(page)
	const pane = page.getByTestId('toc-pane')
	const url = page.url()
	await pointAt(page, nav, 2)
	await expect.poll(() => isOpen(nav)).toBe(true)
	const link = nav.getByRole('link', { name: 'Surfaces that stack' })
	await link.click()
	await expect(link).toHaveAttribute('aria-current', 'location')
	await expect.poll(() => isOpen(nav)).toBe(false)
	// The heading lands 24px under the pane's top (no scroll-margin-top of its own).
	const heading = page.locator('#guide-surfaces')
	await expect
		.poll(async () => {
			const top =
				(await heading.boundingBox())!.y - (await pane.boundingBox())!.y
			return Math.round(top)
		})
		.toBe(24)
	await expect(page.locator('[data-readout="current"]')).toHaveText(
		'guide-surfaces',
	)
	// The pane scrolled, the page and its address did not.
	expect(page.url()).toBe(url)
	expect(await page.evaluate(() => window.scrollY)).toBe(0)
	// The pointer still on the rail is no new hover.
	await page.waitForTimeout(300)
	expect(await isOpen(nav)).toBe(false)
	expect(errors).toEqual([])
})

test('a wheel during a pick’s scroll hands the mark back to the spy', async ({
	page,
}) => {
	const errors = collectErrors(page)
	await openStory(page, 'fluid-toc--default')
	const nav = rail(page)
	const pane = page.getByTestId('toc-pane')
	await pointAt(page, nav, 1)
	await expect.poll(() => isOpen(nav)).toBe(true)
	const link = nav.getByRole('link', { name: 'Quick exits' })
	await link.click()
	await expect(link).toHaveAttribute('aria-current', 'location')
	// The reader takes over at once (a wheel) and the view runs on to the end
	// of the pane. Playwright's own wheel is dropped while a smooth scroll
	// runs, so the takeover is the wheel event and the scroll it moves.
	await pane.evaluate((element) => {
		element.dispatchEvent(
			new WheelEvent('wheel', { bubbles: true, deltaY: 4000 }),
		)
		element.scrollTop = element.scrollHeight
	})
	await expect(
		nav.getByRole('link', { name: 'A skill for your agent' }),
	).toHaveAttribute('aria-current', 'location')
	expect(errors).toEqual([])
})

test('keyboard: Tab opens the list, arrows move along it, Enter hands focus to the heading, Escape closes', async ({
	page,
}) => {
	const errors = collectErrors(page)
	await openStory(page, 'fluid-toc--default')
	const nav = rail(page)
	const first = nav.getByRole('link', { name: 'Springs, not durations' })
	await first.focus()
	await page.keyboard.press('Shift+Tab')
	await page.keyboard.press('Tab')
	await expect(first).toBeFocused()
	await expect.poll(() => isOpen(nav)).toBe(true)
	await expect.poll(() => lit(nav)).toContain('Springs, not durations')

	await page.keyboard.press('ArrowDown')
	await page.keyboard.press('ArrowDown')
	const third = nav.getByRole('link', { name: '1 highlight per list' })
	await expect(third).toBeFocused()
	await expect.poll(() => lit(nav)).toContain('1 highlight per list')
	await page.keyboard.press('End')
	await expect(
		nav.getByRole('link', { name: 'A skill for your agent' }),
	).toBeFocused()
	await page.keyboard.press('Home')
	await expect(first).toBeFocused()

	await page.keyboard.press('Escape')
	await expect.poll(() => isOpen(nav)).toBe(false)
	await expect(first).toBeFocused()

	await third.focus()
	await page.keyboard.press('Enter')
	await expect(page.locator('#guide-hover')).toBeFocused()
	await expect(third).toHaveAttribute('aria-current', 'location')
	await expect.poll(() => isOpen(nav)).toBe(false)
	expect(errors).toEqual([])
})

test('the spy and the mark follow the pane, and the last section is current at its end', async ({
	page,
}) => {
	const errors = collectErrors(page)
	await openStory(page, 'fluid-toc--default')
	const nav = rail(page)
	const pane = page.getByTestId('toc-pane')
	await pane.evaluate((element) => {
		const heading = element.querySelector<HTMLElement>('#guide-hover')!
		element.scrollTop +=
			heading.getBoundingClientRect().top -
			element.getBoundingClientRect().top -
			10
	})
	const hover = nav.getByRole('link', { name: '1 highlight per list' })
	await expect(hover).toHaveAttribute('aria-current', 'location')
	await expect(nav.locator('[aria-current]')).toHaveCount(1)
	// The mark's head and tail close on the section's bar.
	await expect.poll(() => cssVar(nav, '--toc-head')).toBeCloseTo(2, 1)
	await expect.poll(() => cssVar(nav, '--toc-tail')).toBeCloseTo(2, 1)

	// At the end of the scroll the last section is current, even short of the top.
	await pane.evaluate((element) => {
		element.scrollTop = element.scrollHeight
	})
	await expect(
		nav.getByRole('link', { name: 'A skill for your agent' }),
	).toHaveAttribute('aria-current', 'location')
	await expect(page.locator('[data-readout="current"]')).toHaveText(
		'guide-skill',
	)
	expect(errors).toEqual([])
})

test('a long list: the rail is cut to the view, the open list scrolls in a ScrollArea, no native scrollbar', async ({
	page,
}) => {
	const errors = collectErrors(page)
	await openStory(page, 'fluid-toc--long-list')
	const nav = rail(page)
	const pane = page.getByTestId('toc-pane')
	const view = (await pane.boundingBox())!
	await expect(nav).toHaveAttribute('data-cut', '')
	const box = (await nav.boundingBox())!
	// Cut to the view minus 24px a side.
	expect(box.height).toBeLessThanOrEqual(view.height - 48 + 1)
	expect(box.y).toBeGreaterThanOrEqual(view.y + 24 - 1)

	// The mark stays in view as the pane scrolls past the rail's length.
	await pane.evaluate((element) => {
		element.scrollTop = element.scrollHeight * 0.6
	})
	const current = nav.locator('a[aria-current="location"]')
	await expect(current).toHaveCount(1)
	await expect
		.poll(async () => {
			const bar = (await current
				.locator('[data-slot="toc-bar"]')
				.boundingBox())!
			return bar.y >= box.y && bar.y <= box.y + box.height
		})
		.toBe(true)

	await pointAt(page, nav, 4)
	await expect.poll(() => isOpen(nav)).toBe(true)
	const list = nav.locator('[data-slot="scroll-area-viewport"]')
	await expect
		.poll(async () => {
			const open = (await list.boundingBox())!
			return open.height <= view.height - 16 + 1 && open.y >= view.y + 8 - 1
		})
		.toBe(true)
	expect(
		await list.evaluate(
			(element) => element.scrollHeight > element.clientHeight,
		),
	).toBe(true)
	expect(await nativeScrollbars(page)).toEqual([])
	expect(errors).toEqual([])
})

test.describe('touch', () => {
	test.use({ hasTouch: true })

	test('a tap opens the closed rail and a press outside closes it', async ({
		page,
	}) => {
		const errors = collectErrors(page)
		await openStory(page, 'fluid-toc--default')
		const nav = rail(page)
		const box = (await nav.boundingBox())!
		await page.touchscreen.tap(box.x + box.width / 2, box.y + 25)
		await expect.poll(() => isOpen(nav)).toBe(true)
		// The tap opened the list; it followed no link.
		await expect(
			nav.getByRole('link', { name: 'Springs, not durations' }),
		).toHaveAttribute('aria-current', 'location')
		await page.touchscreen.tap(900, 700)
		await expect.poll(() => isOpen(nav)).toBe(false)
		expect(errors).toEqual([])
	})
})

test.describe('reduced motion', () => {
	test.use({ reducedMotion: 'reduce' })

	test('the list fades in place: no magnification, the label fully drawn from the first frame', async ({
		page,
	}) => {
		const errors = collectErrors(page)
		await openStory(page, 'fluid-toc--default')
		const nav = rail(page)
		await pointAt(page, nav, 2)
		await expect.poll(() => isOpen(nav)).toBe(true)
		// Spread jumps; only the surface's and labels' opacity moves.
		expect(await cssVar(nav, '--toc-spread')).toBe(1)
		expect(await cssVar(nav, '--toc-zoom')).toBe(1)
		await expect.poll(() => cssVar(nav, '--toc-shown')).toBe(1)
		await page.mouse.move(800, 600)
		await expect.poll(() => isOpen(nav)).toBe(false)
		await expect.poll(() => cssVar(nav, '--toc-shown')).toBe(0)
		expect(errors).toEqual([])
	})
})

test('a controlled activeId is the mark: the app moves it, the scroll does not', async ({
	page,
}) => {
	const errors = collectErrors(page)
	await openStory(page, 'fluid-toc--controlled')
	const nav = rail(page)
	await expect(
		nav.getByRole('link', { name: '1 highlight per list' }),
	).toHaveAttribute('aria-current', 'location')
	await page.getByRole('radio', { name: 'Quick exits' }).click()
	await expect(nav.getByRole('link', { name: 'Quick exits' })).toHaveAttribute(
		'aria-current',
		'location',
	)
	await page.getByTestId('toc-pane').evaluate((element) => {
		element.scrollTop = element.scrollHeight
	})
	await page.waitForTimeout(200)
	await expect(nav.getByRole('link', { name: 'Quick exits' })).toHaveAttribute(
		'aria-current',
		'location',
	)
	await expect(nav.locator('[aria-current]')).toHaveCount(1)
	expect(errors).toEqual([])
})

test('a label cut short in the open list shows whole in a tooltip on the text side', async ({
	page,
}) => {
	const errors = collectErrors(page)
	await openStory(page, 'fluid-toc--side-right')
	const nav = rail(page)
	await pointAt(page, nav, 4)
	await expect.poll(() => isOpen(nav)).toBe(true)
	const name = 'Long titles that do not fit in the list are cut short'
	const link = nav.getByRole('link', { name })
	const row = (await link.boundingBox())!
	await page.mouse.move(row.x + row.width / 2, row.y + row.height / 2, {
		steps: 3,
	})
	const tooltip = page.locator('[data-slot="tooltip-content"]')
	await expect(tooltip).toBeVisible()
	await expect(tooltip).toHaveText(name)
	// The rail is on the right: the tooltip opens toward the text, on the left.
	const tip = (await tooltip.boundingBox())!
	expect(tip.x + tip.width).toBeLessThanOrEqual(row.x + 1)
	// It never takes the pointer from the row it names.
	await expect.poll(() => lit(nav)).toContain(name)

	// A row whose label fits shows none.
	const fits = nav.getByRole('link', { name: 'Placement' })
	const fitsBox = (await fits.boundingBox())!
	await page.mouse.move(
		fitsBox.x + fitsBox.width / 2,
		fitsBox.y + fitsBox.height / 2,
		{
			steps: 3,
		},
	)
	await expect(tooltip).toBeHidden()
	expect(errors).toEqual([])
})

test('keyboard focus that opens the rail on a cut label shows it whole once the list is open', async ({
	page,
}) => {
	const errors = collectErrors(page)
	await openStory(page, 'fluid-toc--side-right')
	const nav = rail(page)
	await page.mouse.move(0, 0)
	const name = 'Long titles that do not fit in the list are cut short'
	const link = nav.getByRole('link', { name })
	expect(await isOpen(nav)).toBe(false)
	// Focus lands on the closed rail's bar, as a keyboard reaches it.
	await link.evaluate((element: HTMLElement) =>
		element.focus({ focusVisible: true } as FocusOptions),
	)
	await expect.poll(() => isOpen(nav)).toBe(true)
	const tooltip = page.locator('[data-slot="tooltip-content"]')
	await expect(tooltip).toBeVisible()
	await expect(tooltip).toHaveText(name)
	await page.keyboard.press('Escape')
	await expect(tooltip).toBeHidden()
	expect(errors).toEqual([])
})

test('on a scaled stage the pointed row is the one lit and a pick lands the heading', async ({
	page,
}) => {
	const errors = collectErrors(page)
	await openStory(page, 'fluid-toc--scaled')
	const nav = rail(page)
	// Bars are 7.5px apart when the stage is drawn at 75%.
	await pointAt(page, nav, 4, 7.5)
	await expect.poll(() => isOpen(nav)).toBe(true)
	await expect.poll(() => lit(nav)).toContain('Surfaces that stack')
	await nav.getByRole('link', { name: 'Surfaces that stack' }).click()
	const pane = page.getByTestId('toc-pane')
	await expect
		.poll(async () => {
			const top = (await page.locator('#guide-surfaces').boundingBox())!.y
			return Math.round(top - (await pane.boundingBox())!.y)
		})
		.toBe(18)
	expect(errors).toEqual([])
})

test('unmount leaves nothing behind', async ({ page }) => {
	const errors = collectErrors(page)
	await openStory(page, 'fluid-toc--default')
	const nav = rail(page)
	await pointAt(page, nav, 1)
	await expect.poll(() => isOpen(nav)).toBe(true)
	await switchStory(page, 'fluid-marquee--default')
	await expect(page.locator('nav[data-slot="toc"]')).toHaveCount(0)
	await page.mouse.move(10, 10)
	await page.mouse.wheel(0, 200)
	await page.waitForTimeout(300)
	expect(errors).toEqual([])
})
