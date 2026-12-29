import { expect, test, type Locator, type Page } from '@playwright/test'

import { motionTokens } from '../../src/motion/fluid/motion-tokens'
import { holdAnimations, stepAnimation } from '../animation-clock'
import { collectErrors, openStory } from './story'

// ScrollArea on UI SDK (docs/ui-sdk-migration/components/scroll-area.md): the
// look Glaze adds on UI SDK's attributes. Keyboard and naming are the
// conformance contract (tests/conformance/scroll-area.contract.ts); Popover
// and Select keep their lists scrolling in their own specs.

const story = (name: string) => `fluid-scroll-area--${name}`
const bar = '[data-slot="scroll-area-scrollbar"]'
const thumb = '[data-slot="scroll-area-thumb"]'
// The stock moderate tier (src/motion/fluid/springs.ts) through the generator.
const tokens = motionTokens({
	fast: { duration: 0.08, bounce: 0, exit: { duration: 0.06 } },
	moderate: { duration: 0.16, bounce: 0, exit: { duration: 0.12 } },
	slow: { duration: 0.24, bounce: 0.12, exit: { duration: 0.16 } },
})
const fadeIn = Number.parseFloat(tokens.moderateDuration)
const fadeOut = Number(tokens.moderateExit) * 1000
// UI SDK's documented default `scrollHideDelay` (scroll-area.md, "Hide Delay").
const hideDelay = 600

async function open(page: Page, name: string) {
	const errors = collectErrors(page)
	await openStory(page, story(name))
	return () => expect(errors).toEqual([])
}

const css = (target: Locator, property: string) =>
	target.evaluate(
		(node, name) => getComputedStyle(node).getPropertyValue(name),
		property,
	)

/** Moves the pointer into the area (hover reveals the scrollbar). */
async function enter(page: Page, root: Locator) {
	const box = (await root.boundingBox())!
	await page.mouse.move(box.x + 20, box.y + 20)
}

test('content that overflows shows its scrollbar on hover; hidden, it lets presses through', async ({
	page,
}) => {
	const done = await open(page, 'vertical')
	const root = page.locator('[data-slot="scroll-area"]')
	const scrollbar = page.locator(bar)
	await expect(scrollbar).not.toHaveAttribute('data-visible')
	expect(await css(scrollbar, 'opacity')).toBe('0')
	expect(await css(scrollbar, 'pointer-events')).toBe('none')
	await enter(page, root)
	await expect(scrollbar).toHaveAttribute('data-visible')
	await expect.poll(() => css(scrollbar, 'opacity')).toBe('1')
	expect(await css(scrollbar, 'pointer-events')).toBe('auto')
	done()
})

test('fade: the edge with more to scroll dissolves, the true start and end stay crisp', async ({
	page,
}) => {
	const done = await open(page, 'the-fade')
	const viewport = page.locator('[data-slot="scroll-area-viewport"]')
	// The mask's first and last stops: the start and end edge strengths.
	const edges = () =>
		viewport.evaluate((node) => {
			const mask = getComputedStyle(node).maskImage
			const alphas = [...mask.matchAll(/rgba?\(([^)]*)\)/g)].map((m) => {
				const parts = m[1]!.split(/[ ,/]+/).filter(Boolean)
				return parts.length === 4 ? Number(parts[3]) : 1
			})
			return { start: alphas[0], end: alphas.at(-1) }
		})
	expect(await css(viewport, 'mask-image')).toContain('linear-gradient')
	await expect.poll(edges).toEqual({ start: 1, end: 0 })
	await viewport.evaluate((node) => node.scrollTo({ top: node.scrollHeight }))
	await expect.poll(edges).toEqual({ start: 0, end: 1 })
	await viewport.evaluate((node) => node.scrollTo({ top: 120 }))
	await expect.poll(edges).toEqual({ start: 0, end: 0 })
	done()
})

test('fade: a region scrolled down that stops overflowing is crisp again', async ({
	page,
}) => {
	const done = await open(page, 'the-fade')
	const viewport = page.locator('[data-slot="scroll-area-viewport"]')
	const start = () =>
		viewport.evaluate((node) => {
			const first = getComputedStyle(node).maskImage.match(/rgba?\(([^)]*)\)/)
			const parts = first![1]!.split(/[ ,/]+/).filter(Boolean)
			return parts.length === 4 ? Number(parts[3]) : 1
		})
	await viewport.evaluate((node) => node.scrollTo({ top: 120 }))
	await expect.poll(start).toBe(0)
	// The content shrinks under the reader (a filter leaves one row).
	await viewport.evaluate((node) => {
		const content = node.firstElementChild as HTMLElement
		content.style.height = '20px'
		content.style.overflow = 'hidden'
	})
	await expect
		.poll(() => viewport.evaluate((n) => n.scrollHeight - n.clientHeight))
		.toBe(0)
	await expect.poll(start).toBe(1)
	done()
})

test('horizontal fade right to left: the inline start is the right edge, crisp until scrolled past', async ({
	page,
}) => {
	const done = await open(page, 'horizontal-rtl')
	const viewport = page.locator('[data-slot="scroll-area-viewport"]')
	// The physical edges' strengths, whichever way the gradient runs.
	const edges = () =>
		viewport.evaluate((node) => {
			const mask = getComputedStyle(node).maskImage
			const alphas = [...mask.matchAll(/rgba?\(([^)]*)\)/g)].map((m) => {
				const parts = m[1]!.split(/[ ,/]+/).filter(Boolean)
				return parts.length === 4 ? Number(parts[3]) : 1
			})
			const toLeft = /to left/.test(mask)
			const [first, last] = [alphas[0], alphas.at(-1)]
			return toLeft
				? { left: last, right: first }
				: { left: first, right: last }
		})
	await expect.poll(edges).toEqual({ left: 0, right: 1 })
	await viewport.evaluate((node) =>
		node.scrollTo({ left: -(node.scrollWidth - node.clientWidth) }),
	)
	await expect.poll(edges).toEqual({ left: 1, right: 0 })
	done()
})

test('a viewport without fade has no mask', async ({ page }) => {
	const done = await open(page, 'vertical')
	expect(
		await css(page.locator('[data-slot="scroll-area-viewport"]'), 'mask-image'),
	).toBe('none')
	done()
})

test('content that fits shows no scrollbar', async ({ page }) => {
	const done = await open(page, 'fits')
	await enter(page, page.locator('[data-slot="scroll-area"]'))
	await expect(page.locator('[data-slot="scroll-area"]')).toHaveAttribute(
		'data-hovering',
	)
	await expect(page.locator(bar)).not.toHaveAttribute('data-visible')
	expect(await css(page.locator(bar), 'opacity')).toBe('0')
	done()
})

test('the scrollbar fades in on the moderate time, and out on its exit after the hide delay', async ({
	page,
}) => {
	const done = await open(page, 'vertical')
	const root = page.locator('[data-slot="scroll-area"]')
	const scrollbar = page.locator(bar)
	const opacity = (element: Element) =>
		Number(getComputedStyle(element).opacity)
	await holdAnimations(page, bar, 'now')
	await enter(page, root)
	const shown = await stepAnimation(scrollbar, opacity)
	expect(shown.name).toBe('opacity')
	expect(shown.duration).toBe(fadeIn)
	expect(shown.steps.map((step) => step.value)).toEqual(
		[...shown.steps.map((step) => step.value)].sort((a, b) => a - b),
	)
	expect(shown.steps[0]!.value).toBe(0)
	expect(shown.steps.at(-1)!.value).toBe(1)
	// Leaving: the scrollbar stays for UI SDK's hide delay, then fades.
	const hidden = scrollbar.evaluate(
		(element) =>
			new Promise<number>((resolve) => {
				const start = performance.now()
				new MutationObserver(() => {
					if (!element.hasAttribute('data-visible'))
						resolve(performance.now() - start)
				}).observe(element, { attributes: true })
			}),
	)
	await page.mouse.move(0, 0)
	const after = await hidden
	expect(after).toBeGreaterThanOrEqual(hideDelay - 50)
	expect(after).toBeLessThanOrEqual(hideDelay + 250)
	const gone = await stepAnimation(scrollbar, opacity)
	expect(gone.duration).toBe(fadeOut)
	expect(gone.steps[0]!.value).toBe(1)
	expect(gone.steps.at(-1)!.value).toBe(0)
	done()
})

test('a scroll alone shows the scrollbar, and it hides once scrolling stops', async ({
	page,
}) => {
	const done = await open(page, 'vertical')
	const scrollbar = page.locator(bar)
	await page
		.locator('[data-slot="scroll-area-viewport"]')
		.evaluate((element) => element.scrollBy(0, 120))
	await expect(scrollbar).toHaveAttribute('data-visible')
	await expect(scrollbar).not.toHaveAttribute('data-visible', {
		timeout: hideDelay + 1000,
	})
	done()
})

test('the thumb widens and darkens over its track, darker still while dragged; the drag scrolls', async ({
	page,
}) => {
	const done = await open(page, 'vertical')
	const viewport = page.locator('[data-slot="scroll-area-viewport"]')
	const handle = page.locator(thumb)
	await enter(page, page.locator('[data-slot="scroll-area"]'))
	await expect(page.locator(bar)).toHaveAttribute('data-visible')
	expect(await css(handle, 'width')).toBe('4px')
	expect(await css(handle, 'background-color')).toMatch(/ 0\.08\)$/)
	const box = (await handle.boundingBox())!
	const x = box.x + box.width / 2
	const y = box.y + box.height / 2
	await page.mouse.move(x, y, { steps: 2 })
	await expect.poll(() => css(handle, 'width')).toBe('6px')
	await expect.poll(() => css(handle, 'background-color')).toMatch(/ 0\.12\)$/)
	await page.mouse.down()
	await page.mouse.move(x, y + 40, { steps: 4 })
	await expect(handle).toHaveAttribute('data-dragging')
	await expect.poll(() => css(handle, 'background-color')).toMatch(/ 0\.16\)$/)
	await page.mouse.up()
	expect(
		await viewport.evaluate((element) => element.scrollTop),
	).toBeGreaterThan(100)
	done()
})

test('the thumb stays inside its track at both ends, 4px in', async ({
	page,
}) => {
	const done = await open(page, 'both')
	const viewport = page.locator('[data-slot="scroll-area-viewport"]')
	for (const orientation of ['vertical', 'horizontal'] as const) {
		const track = page.locator(`${bar}[data-orientation="${orientation}"]`)
		const handle = track.locator(thumb)
		const [start, end] =
			orientation === 'vertical'
				? (['y', 'height'] as const)
				: (['x', 'width'] as const)
		// The gap between the thumb and the track's start, and its end.
		const gaps = async () => {
			const t = (await track.boundingBox())!
			const h = (await handle.boundingBox())!
			return [
				Math.round(h[start] - t[start]),
				Math.round(t[start] + t[end] - (h[start] + h[end])),
			]
		}
		await viewport.evaluate((element) => element.scrollTo(0, 0))
		await expect.poll(async () => (await gaps())[0]).toBe(4)
		await viewport.evaluate((element) => element.scrollTo(1e5, 1e5))
		await expect.poll(async () => (await gaps())[1]).toBe(4)
	}
	done()
})

test('right to left, the vertical scrollbar sits on the left', async ({
	page,
}) => {
	const done = await open(page, 'rtl')
	const root = (await page.locator('[data-slot="scroll-area"]').boundingBox())!
	const vertical = (await page
		.locator(`${bar}[data-orientation="vertical"]`)
		.boundingBox())!
	expect(vertical.x - root.x).toBeLessThanOrEqual(1)
	done()
})

test.describe('forced colors', () => {
	test.use({ forcedColors: 'active' })

	test('the thumb is drawn in CanvasText', async ({ page }) => {
		const done = await open(page, 'auto')
		const handle = page.locator(thumb)
		await expect(page.locator(bar)).toHaveAttribute('data-visible')
		const color = await css(handle, 'background-color')
		const canvasText = await page.evaluate(() => {
			const probe = document.createElement('div')
			probe.style.color = 'CanvasText'
			document.body.append(probe)
			const value = getComputedStyle(probe).color
			probe.remove()
			return value
		})
		expect(color).toBe(canvasText)
		done()
	})
})

// UI SDK makes Select's scrolling viewport a tab stop (its options are not
// tabbable), but Tab leaves the open list first: the stop is never reached.
test("Tab never lands on Select's list scroller", async ({ page }) => {
	const errors = collectErrors(page)
	await openStory(page, 'fluid-select--scrollable-list')
	await page.getByRole('combobox').click()
	await expect(page.getByRole('option').first()).toBeVisible()
	for (const key of ['Tab', 'Shift+Tab']) {
		await page.keyboard.press(key)
		expect(
			await page.evaluate(
				() =>
					document.activeElement?.getAttribute('data-slot') ===
					'scroll-area-viewport',
			),
		).toBe(false)
	}
	expect(errors).toEqual([])
})

test('composed from the layers: the same region, scrolling, scrollbar and thumb as the pre-bound scroll area', async ({
	page,
}) => {
	const done = await open(page, 'composed-from-the-layers')
	for (const name of ['Composed', 'Pre-bound']) {
		const viewport = page.getByRole('region', { name, exact: true })
		const root = viewport.locator('xpath=..')
		const scrollbar = root.locator(bar)
		await expect(scrollbar).toHaveCount(1)
		await expect(scrollbar.locator(thumb)).toHaveCount(1)
		await expect(scrollbar).not.toHaveAttribute('data-visible')
		await enter(page, root)
		await expect(scrollbar).toHaveAttribute('data-visible')
		await expect.poll(() => css(scrollbar, 'opacity')).toBe('1')
		expect(await css(scrollbar, 'width')).toBe('10px')
		await page.mouse.wheel(0, 200)
		await expect
			.poll(() => viewport.evaluate((node) => node.scrollTop))
			.toBeGreaterThan(0)
		await page.mouse.move(0, 0)
	}
	done()
})
