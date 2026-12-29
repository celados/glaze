import type { Locator, Page } from '@playwright/test'

import { expect, test } from '@playwright/test'
import { readFileSync } from 'node:fs'

import { collectFindings, type Finding } from '../diagnostics/sweep'
import { detachedElements, skipOnDevServer } from './leaks'
import { collectErrors, openStory, switchStory } from './story'

// Slider on UI SDK (docs/ui-sdk-migration/components/slider.md): the look, motion,
// pointer and touch drags, forms and Glaze's layering. Keyboard, focus and ARIA
// are the conformance contract (tests/conformance/slider.contract.ts).
// Everything reads what a user or assistive technology observes (role, value,
// focus, computed style, geometry) or UI SDK's documented attributes
// (data-slot, data-dragging, data-disabled).

const story = (name: string) => `fluid-slider--${name}`

/** Opens a story, failing the test on page errors and Solid dev diagnostics. */
async function open(page: Page, name: string, globals = {}) {
	const errors = collectErrors(page)
	const findings: Finding[] = []
	collectFindings(page, () => name, findings)
	await openStory(page, story(name), globals)
	return () => {
		expect(errors).toEqual([])
		expect(findings).toEqual([])
	}
}

/** A thumb's range input, by its accessible name. */
const thumb = (page: Page, name: string) =>
	page.getByRole('slider', { name, exact: true })
/** The thumb element (UI SDK's part) around a range input. */
const knob = (input: Locator) => input.locator('xpath=..')
/** The slider root around a range input. */
const rootOf = (input: Locator) =>
	input.locator('xpath=ancestor::*[@data-slot="slider"][1]')
const part = (input: Locator, slot: string) =>
	rootOf(input).locator(`[data-slot="${slot}"]`)
/** The visible shape: the `track` look's pill, or the row. */
const shape = (input: Locator) =>
	part(input, 'slider-preview').locator('xpath=..')
const hiddenInput = (input: Locator) =>
	rootOf(input).locator(':scope > [data-slot="slider-input"]')

const css = (target: Locator, property: string, pseudo?: string) =>
	target.evaluate(
		(node, [name, at]) =>
			getComputedStyle(node, at ?? null).getPropertyValue(name!),
		[property, pseudo] as const,
	)

const box = async (target: Locator) => (await target.boundingBox())!
const center = async (target: Locator) => {
	const b = await box(target)
	return { x: b.x + b.width / 2, y: b.y + b.height / 2 }
}
const near = (actual: number, expected: number, within = 0.5) =>
	expect(Math.abs(actual - expected)).toBeLessThanOrEqual(within)

/**
 * Waits until nothing in the slider is still moving (no running transition). It
 * first lets two frames pass: a transition a change just caused starts at the
 * next style update, and a check before it would see nothing running.
 */
const settled = async (input: Locator) => {
	await input.evaluate(
		() =>
			new Promise((done) =>
				requestAnimationFrame(() => requestAnimationFrame(() => done(null))),
			),
	)
	await expect
		.poll(() =>
			rootOf(input).evaluate(
				(root) =>
					root
						.getAnimations({ subtree: true })
						.filter((a) => a.playState === 'running').length,
			),
		)
		.toBe(0)
}

/**
 * Drags a thumb from its center by `dx`, `dy` in `steps` moves. After every
 * move, once the next frame is painted, it reads how far the thumb's center is
 * from the pointer along the axis, and returns the largest distance.
 */
async function dragThumb(
	page: Page,
	input: Locator,
	dx: number,
	dy = 0,
	steps = 12,
) {
	const start = await center(knob(input))
	await page.mouse.move(start.x, start.y)
	await page.mouse.down()
	let worst = 0
	for (let i = 1; i <= steps; i++) {
		const x = start.x + (dx * i) / steps
		const y = start.y + (dy * i) / steps
		await page.mouse.move(x, y)
		await page.evaluate(
			() => new Promise((done) => requestAnimationFrame(() => done(null))),
		)
		const now = await center(knob(input))
		worst = Math.max(worst, dy ? Math.abs(now.y - y) : Math.abs(now.x - x))
	}
	await page.mouse.up()
	return worst
}

/**
 * A duration of the generated motion tokens (src/styles/tokens.stylex.ts,
 * written by scripts/generate-motion-tokens.mjs), never a literal.
 */
function generatedMs(key: string) {
	const source = readFileSync(
		new URL('../../src/styles/tokens.stylex.ts', import.meta.url),
		'utf8',
	)
	const value = new RegExp(`\\b${key}: '(\\d+)ms'`).exec(source)?.[1]
	if (!value) throw new Error(`motion.${key} not found in tokens.stylex.ts`)
	return Number(value)
}

/** Pixels per step along the track. */
const stepPx = async (input: Locator) => {
	const track = await box(part(input, 'slider-track'))
	const [min, max, step] = await input.evaluate((el: HTMLInputElement) => [
		Number(el.getAttribute('aria-valuemin') ?? el.min),
		Number(el.getAttribute('aria-valuemax') ?? el.max),
		Number(el.step || 1),
	])
	return (track.width * step) / (max - min || 1)
}

/**
 * Samples the first thumb's center x on every frame from `act`'s first
 * pointerdown or keydown until it has been still for 300ms: when it first moved
 * and when it last moved, from the event, and the frame interval.
 */
async function sampleThumb(page: Page, act: () => Promise<void>) {
	await page.evaluate(() => {
		const w = window as unknown as {
			__thumb: { origin: number; frames: [number, number][]; done: boolean }
		}
		w.__thumb = { origin: NaN, frames: [], done: false }
		const read = () => {
			const b = document
				.querySelector('[data-slot="slider-thumb"]')!
				.getBoundingClientRect()
			return b.x + b.width / 2
		}
		const start = (event: Event) => {
			if (!Number.isNaN(w.__thumb.origin)) return
			w.__thumb.origin = event.timeStamp
			w.__thumb.frames.push([event.timeStamp, read()])
			const tick = (now: number) => {
				const frames = w.__thumb.frames
				frames.push([now, read()])
				const moved = frames.findLastIndex(
					([, x], i) => i > 0 && Math.abs(x - frames[i - 1]![1]) > 0.05,
				)
				const still = moved === -1 ? 0 : now - frames[moved]![0]
				if (still < 300 && now - w.__thumb.origin < 4000)
					requestAnimationFrame(tick)
				else w.__thumb.done = true
			}
			requestAnimationFrame(tick)
		}
		for (const type of ['pointerdown', 'keydown'])
			document.addEventListener(type, start, { capture: true, once: true })
	})
	await act()
	await page.waitForFunction(
		() => (window as unknown as { __thumb: { done: boolean } }).__thumb.done,
	)
	const { origin, frames } = await page.evaluate(
		() =>
			(
				window as unknown as {
					__thumb: { origin: number; frames: [number, number][] }
				}
			).__thumb,
	)
	const moves = frames
		.map(([t, x], i) => ({
			t,
			moved: i > 0 && Math.abs(x - frames[i - 1]![1]) > 0.05,
		}))
		.filter((f) => f.moved)
	expect(moves.length).toBeGreaterThan(0)
	const intervals = frames
		.slice(2)
		.map(([t], i) => t - frames[i + 1]![0])
		.sort((a, b) => a - b)
	return {
		firstMove: moves[0]!.t - origin,
		settled: moves.at(-1)!.t - origin,
		frameMs: intervals[Math.floor(intervals.length / 2)]!,
		moving: moves.length,
	}
}

test.describe('Slider', () => {
	// Geometry: FF's formulas, read from the boxes the page lays out (no font
	// metrics), so they hold on every platform. The full box-by-box comparison
	// with origin/next is in docs/ui-sdk-migration/components/slider.md.
	test('track look: the value at the side of a 36px band, the 18px pill 1px inside it, a 20px knob box, the fill from the pill to 1px past the knob', async ({
		page,
	}) => {
		const done = await open(page, 'compact')
		const value = thumb(page, 'Value')
		const root = await box(rootOf(value))
		const shown = await box(part(value, 'slider-value'))
		const pill = await box(shape(value))
		expect(root.height).toBe(36)
		near(shown.x, root.x)
		// FF's row: the value, an 8px gap, the area; the pill 1px inside it.
		near(pill.x, shown.x + shown.width + 8 + 1)
		expect(pill.height).toBe(18)
		near(pill.y, root.y + 9)
		const k = await box(knob(value))
		expect([k.width, k.height]).toEqual([20, 20])
		near(k.y, root.y + 8)
		// The knob box travels the area less its own width: 25% of it.
		const area = { x: pill.x - 1, width: pill.width + 2 }
		near(k.x, area.x + 0.25 * (area.width - 20))
		expect(await css(knob(value), 'width', '::before')).toBe('16px')
		expect(await css(knob(value), 'background-color', '::before')).toBe(
			'rgb(255, 255, 255)',
		)
		const fill = await box(part(value, 'slider-indicator'))
		near(fill.x, pill.x + 1)
		near(fill.x + fill.width, k.x + 10 + 1)
		expect(fill.height).toBe(16)
		// Home and End keep the knob box 1px inside the pill's border.
		await value.focus()
		await page.keyboard.press('Home')
		await settled(value)
		near((await box(knob(value))).x, pill.x - 1)
		await page.keyboard.press('End')
		await settled(value)
		const end = await box(knob(value))
		near(end.x + end.width, pill.x + pill.width + 1)
		done()
	})

	test('value position: left and right of the track, above, below, or in a bubble over each thumb', async ({
		page,
	}) => {
		const done = await open(page, 'value-display')
		const [left, right, tooltip] = await page.getByRole('slider').all()
		const valueOf = (input: Locator) => box(part(input, 'slider-value'))
		const a = await valueOf(left!)
		near((await box(shape(left!))).x, a.x + a.width + 9)
		await expect(part(left!, 'slider-label')).toHaveText('Volume:')
		const b = await valueOf(right!)
		const pill = await box(shape(right!))
		near(b.x, pill.x + pill.width + 1 + 8)
		expect((await box(rootOf(right!))).height).toBe(36)
		// `tooltip`: 16px of room above the band, a bubble per thumb, no value.
		const t = await box(rootOf(tooltip!))
		expect(t.height).toBe(52)
		near((await box(shape(tooltip!))).y, t.y + 16 + 9)
		await expect(part(tooltip!, 'slider-value')).toHaveCount(0)
		const bubble = part(tooltip!, 'slider-tooltip')
		await expect(bubble).toHaveText('50')
		expect(await css(bubble.locator('div'), 'opacity')).toBe('0')
		await part(tooltip!, 'slider-control').hover()
		await expect.poll(() => css(bubble.locator('div'), 'opacity')).toBe('1')
		const k = await center(knob(tooltip!))
		const tip = await box(bubble.locator('span'))
		near(tip.x + tip.width / 2, k.x)
		near(tip.y, t.y - 14)
		await page.mouse.move(0, 0)
		await expect.poll(() => css(bubble.locator('div'), 'opacity')).toBe('0')
		// `top` and `bottom` (the fixture's Features): 13px of text and the band.
		await openStory(page, story('features'))
		const price = thumb(page, 'Price minimum')
		const top = await box(rootOf(price))
		expect(top.height).toBe(49)
		near((await box(part(price, 'slider-value'))).y, top.y)
		const grid = thumb(page, 'Grid')
		const bottom = await box(rootOf(grid))
		expect(bottom.height).toBe(49)
		near((await box(part(grid, 'slider-value'))).y, bottom.y + 36)
		done()
	})

	test('the default look follows the props: a plain slider is the pips row, size="compact" and track-only props draw the track', async ({
		page,
	}) => {
		const done = await open(page, 'read-only')
		const volume = thumb(page, 'Volume')
		expect((await box(shape(volume))).height).toBe(32)
		expect((await box(knob(volume))).width).toBe(2)
		await expect(
			rootOf(volume).locator('[data-slot="slider-step"]'),
		).toHaveCount(101)
		await openStory(page, story('compact'))
		expect((await box(shape(thumb(page, 'Value')))).height).toBe(18)
		await openStory(page, story('range'))
		expect((await box(shape(thumb(page, 'Minimum')))).height).toBe(18)
		done()
	})

	test('pips: the line at 12 + p(w - 24), the fill edge at 20 + p(w - 20), empty at the minimum, full at the maximum', async ({
		page,
	}) => {
		const done = await open(page, 'default')
		const roundness = thumb(page, 'Roundness')
		const row = await box(shape(roundness))
		expect(row.height).toBe(32)
		const inner = { x: row.x + 1, w: row.width - 2 }
		// At rest the line is 14px; it lengthens to 16px while active (focus).
		expect((await box(knob(roundness))).height).toBe(14)
		const check = async (p: number) => {
			await settled(roundness)
			const line = await box(knob(roundness))
			expect(line.width).toBe(2)
			near(line.x + 1, inner.x + 12 + p * (inner.w - 24))
			const fill = await box(part(roundness, 'slider-indicator'))
			near(fill.x, inner.x)
			near(fill.width, p === 0 ? 0 : 20 + p * (inner.w - 20))
			expect(fill.height).toBe(30)
		}
		await check(0.5)
		await roundness.focus()
		await page.keyboard.press('Home')
		await check(0)
		await page.keyboard.press('ArrowRight')
		await check(0.25)
		await page.keyboard.press('End')
		await check(1)
		// The pips: one per step, masked out up to the fill's edge.
		const pips = rootOf(roundness).locator('[data-slot="slider-step"]')
		await expect(pips).toHaveCount(5)
		await page.keyboard.press('Home')
		await settled(roundness)
		const mask = await css(pips.first().locator('xpath=../..'), 'mask-image')
		expect(mask).toMatch(/^linear-gradient/)
		done()
	})

	test('scrubber: the fill is the value share of the row, the line 8px behind its edge, 9px in at the minimum; no pips', async ({
		page,
	}) => {
		const done = await open(page, 'default-scrubber')
		const volume = thumb(page, 'Volume')
		await expect(
			rootOf(volume).locator('[data-slot="slider-step"]'),
		).toHaveCount(0)
		const row = await box(shape(volume))
		const inner = { x: row.x + 1, w: row.width - 2 }
		const check = async (p: number) => {
			await settled(volume)
			const fill = await box(part(volume, 'slider-indicator'))
			near(fill.x, inner.x)
			near(fill.width, p * inner.w)
			const line = await box(knob(volume))
			near(line.x + 1, inner.x + (p === 0 ? 9 : p * inner.w - 8))
		}
		await check(0.5)
		await volume.focus()
		await page.keyboard.press('Home')
		await check(0)
		await page.keyboard.press('End')
		await check(1)
		// A press maps over the whole row, its border included, as FF's.
		await page.mouse.click(row.x + row.width * 0.25, row.y + row.height / 2)
		await expect(volume).toHaveValue('25')
		await expect(part(volume, 'slider-value')).toHaveText('25%')
		done()
	})

	test('pips: hover lights the text and the line; keyboard focus rings the row; a press maps over the whole row', async ({
		page,
	}) => {
		const done = await open(page, 'default')
		const roundness = thumb(page, 'Roundness')
		const row = shape(roundness)
		const label = part(roundness, 'slider-label')
		const restText = await css(label, 'color')
		const restLine = await css(knob(roundness), 'background-color')
		expect(await css(row, 'outline-color')).toBe('rgba(0, 0, 0, 0)')
		await row.hover()
		await expect.poll(() => css(label, 'color')).not.toBe(restText)
		await expect
			.poll(() => css(knob(roundness), 'background-color'))
			.not.toBe(restLine)
		await expect.poll(async () => (await box(knob(roundness))).height).toBe(16)
		await page.mouse.move(0, 0)
		await page.keyboard.press('Tab')
		await expect(roundness).toBeFocused()
		await expect
			.poll(() => css(row, 'outline-color'))
			.not.toBe('rgba(0, 0, 0, 0)')
		// FF maps the whole row (border box) to the steps: 13% of it is past the
		// midpoint to 1, which a track inset to the line's 12px would read as 0.
		const r = await box(row)
		await page.mouse.click(r.x + r.width * 0.13, r.y + r.height / 2)
		await expect(roundness).toHaveValue('1')
		done()
	})

	test('click-to-edit: a click opens a number field; Enter commits clamped and snapped, leaving commits, Escape cancels', async ({
		page,
	}) => {
		const done = await open(page, 'format')
		const opacity = thumb(page, 'Opacity')
		const text = part(opacity, 'slider-value-text')
		await expect(text).toHaveText('75%')
		await text.click()
		const field = page.getByRole('spinbutton', { name: 'Edit Opacity' })
		await expect(field).toBeFocused()
		await expect(field).toHaveValue('75')
		// The draft is selected: typing replaces it (75 → 42, not 7542).
		await page.keyboard.type('42')
		await page.keyboard.press('Enter')
		await expect(opacity).toHaveValue('42')
		await expect(text).toHaveText('42%')
		await expect(opacity).toBeFocused()
		await expect(field).toHaveCount(0)
		// Leaving the field commits, clamped to the bounds.
		await text.click()
		await expect(field).toBeFocused()
		await page.keyboard.type('250')
		await page.mouse.click(5, 5)
		await expect(opacity).toHaveValue('100')
		// Escape cancels.
		await text.click()
		await expect(field).toBeFocused()
		await page.keyboard.type('7')
		await page.keyboard.press('Escape')
		await expect(opacity).toHaveValue('100')
		await expect(opacity).toBeFocused()
		// Snapped to the step (Quarters: 25) and to a value list.
		await openStory(page, story('steps'))
		const quarters = thumb(page, 'Quarters')
		await part(quarters, 'slider-value-text').first().click()
		await expect(page.getByRole('spinbutton')).toBeFocused()
		await page.keyboard.type('63')
		await page.keyboard.press('Enter')
		await expect(quarters).toHaveValue('75')
		await openStory(page, story('non-uniform-steps'))
		const rating = thumb(page, 'Rating')
		await part(rating, 'slider-value-text').click()
		await expect(page.getByRole('spinbutton')).toBeFocused()
		await page.keyboard.type('0.6')
		await page.keyboard.press('Enter')
		await expect(rating).toHaveValue('0.5')
		// A range edits each end; a disabled slider opens nothing.
		await openStory(page, story('min-gap'))
		const ends = part(thumb(page, 'Price minimum'), 'slider-value-text')
		await ends.first().click()
		await expect(
			page.getByRole('spinbutton', { name: 'Edit Price minimum' }),
		).toBeFocused()
		await page.keyboard.type('30')
		await page.keyboard.press('Enter')
		await expect(page.locator('[data-readout="slider"]')).toHaveText('30–60')
		// An edit is a user change: it commits once.
		await expect(page.locator('[data-readout="slider-end"]')).toHaveText(
			'30–60',
		)
		await openStory(page, story('disabled'))
		await part(thumb(page, 'Locked'), 'slider-value-text').click({
			force: true,
		})
		await expect(page.getByRole('spinbutton')).toHaveCount(0)
		done()
	})

	test('hover preview: a mouse over the track shows the band from the knob and the value a press would set; a press hides it', async ({
		page,
	}) => {
		const done = await open(page, 'compact')
		const value = thumb(page, 'Value')
		const band = part(value, 'slider-preview')
		const bubble = part(value, 'slider-tooltip')
		const control = await box(part(value, 'slider-control'))
		await expect(band).not.toHaveAttribute('data-shown')
		const x = control.x + control.width * 0.8
		await page.mouse.move(x - 4, control.y + 18)
		await page.mouse.move(x, control.y + 18)
		await expect(band).toHaveAttribute('data-shown', '')
		// The value FF's math gives: the knob box's travel, snapped to the step.
		const usable = control.width - 20
		const expected = Math.round(((x - control.x - 10) / usable) * 100)
		await expect(bubble).toHaveText(String(expected))
		// FF's band: from 1px past the knob's center to 1px past the point.
		const k = await center(knob(value))
		const b = await box(band)
		near(b.x, k.x + 1)
		near(b.x + b.width, control.x + 1 + 10 + (expected / 100) * usable)
		const inner = bubble.locator('div')
		// FF's 100ms show delay, a ratio of the fast tier (no literal).
		expect(await css(inner, 'transition-delay')).toBe(
			`${(generatedMs('fastDuration') * 5) / 4 / 1000}s`,
		)
		await expect.poll(() => css(inner, 'opacity')).toBe('1')
		// FF's preview fade: `{ duration: 0.15 }` (a ratio of the moderate
		// tier) on Motion's default tween ease, "easeOut" (CSS `ease-out`).
		expect(await css(band, 'transition-timing-function')).toBe('ease-out')
		expect(await css(band, 'transition-duration')).toBe(
			`${(generatedMs('moderateDuration') * 15) / 16 / 1000}s`,
		)
		const tip = await box(bubble.locator('span'))
		near(tip.x + tip.width / 2, control.x + 10 + (expected / 100) * usable, 1)
		// A press hides both; so does leaving.
		await page.mouse.down()
		await expect(band).not.toHaveAttribute('data-shown')
		await expect.poll(() => css(inner, 'opacity')).toBe('0')
		await page.mouse.up()
		await page.mouse.move(x + 2, control.y + 18)
		await expect(band).toHaveAttribute('data-shown', '')
		await page.mouse.move(0, 0)
		await expect(band).not.toHaveAttribute('data-shown')
		// The row shows it too, over the row.
		await openStory(page, story('default'))
		const roundness = thumb(page, 'Roundness')
		const row = await box(shape(roundness))
		await page.mouse.move(row.x + row.width * 0.9, row.y + 16)
		await expect(part(roundness, 'slider-preview')).toHaveAttribute(
			'data-shown',
			'',
		)
		await expect(part(roundness, 'slider-tooltip')).toHaveText('4')
		done()
	})

	test('pips: hovering the current step leaves no stub and centers the bubble on its line', async ({
		page,
	}) => {
		const done = await open(page, 'default')
		const value = thumb(page, 'Roundness')
		await value.press('ArrowLeft')
		await settled(value)
		const line = await center(knob(value))
		await page.mouse.move(line.x, line.y)
		const band = part(value, 'slider-preview')
		const tip = part(value, 'slider-tooltip')
		await expect(band).toHaveAttribute('data-shown', '')
		await expect(tip).toHaveText('1')
		await settled(value)
		expect((await box(band)).width).toBeLessThanOrEqual(1)
		near((await center(tip.locator('span'))).x, line.x, 0.5)
		// A second pointer cannot move or dismiss the mouse's preview.
		await part(value, 'slider-control').dispatchEvent('pointermove', {
			pointerType: 'pen',
			clientX: line.x + 100,
		})
		await expect(band).toHaveAttribute('data-shown', '')
		await expect(tip).toHaveText('1')
		done()
	})

	test('a hovering pen on a mouse-capable screen does not reveal the thumb bubble', async ({
		page,
	}) => {
		const done = await open(page, 'value-display')
		const zoom = thumb(page, 'Zoom')
		const control = part(zoom, 'slider-control')
		const point = await center(control)
		const cdp = await page.context().newCDPSession(page)
		await cdp.send('Input.dispatchMouseEvent', {
			type: 'mouseMoved',
			pointerType: 'pen',
			...point,
		})
		await cdp.detach()
		await settled(zoom)
		await expect(part(zoom, 'slider-tooltip').locator('div')).toHaveCSS(
			'opacity',
			'0',
		)
		done()
	})

	test('hover preview: one hover measures once, and a scroll or a resize during it measures again', async ({
		page,
	}) => {
		const done = await open(page, 'compact')
		const value = thumb(page, 'Value')
		const bubble = part(value, 'slider-tooltip')
		// The slider's container scrolls sideways: a wide spacer after it.
		await rootOf(value).evaluate((slider) => {
			const scroller = slider.parentElement!
			scroller.id = 'scroller'
			scroller.style.width = `${scroller.offsetWidth}px`
			scroller.style.overflowX = 'auto'
			const room = document.createElement('div')
			room.style.cssText = 'width: 3000px; height: 1px; flex: none'
			scroller.append(room)
		})
		const controlBox = () => box(part(value, 'slider-control'))
		const control = await controlBox()
		const y = control.y + 18
		const x = control.x + control.width * 0.5
		/** The value FF's math gives at viewport x over the control's box. */
		const valueAt = (at: number, c: { x: number; width: number }) =>
			String(
				Math.round(
					(Math.min(c.width - 20, Math.max(0, at - c.x - 10)) /
						(c.width - 20)) *
						100,
				),
			)
		await page.mouse.move(x - 4, y)
		await page.mouse.move(x, y)
		await expect(bubble).toHaveText(valueAt(x, control))
		// The page scrolls 40px under a resting pointer: once the scroll event
		// has come, the next move reads the track's new place.
		await page.evaluate(
			() =>
				new Promise((done) => {
					const scroller = document.querySelector('#scroller')!
					scroller.addEventListener('scroll', () => done(null), {
						once: true,
					})
					scroller.scrollBy(40, 0)
				}),
		)
		const scrolled = await controlBox()
		near(scrolled.x, control.x - 40)
		await page.mouse.move(x + 1, y)
		await expect(bubble).toHaveText(valueAt(x + 1, scrolled))
		// A resize that moves the track: the next move reads its new place.
		await page.mouse.move(0, 0)
		await page.evaluate(() =>
			document.querySelector('#scroller')!.scrollTo(0, 0),
		)
		await page.mouse.move(x, y)
		await expect(bubble).toHaveText(valueAt(x, control))
		// (A window resize that moves it: here, the container's padding, then
		// the window's resize event.)
		await page.evaluate(() => {
			document.querySelector<HTMLElement>(
				'#scroller',
			)!.style.paddingInlineStart = '60px'
			dispatchEvent(new Event('resize'))
		})
		const moved = await controlBox()
		expect(Math.abs(moved.x - control.x)).toBeGreaterThan(20)
		await page.mouse.move(x + 1, y)
		await expect(bubble).toHaveText(valueAt(x + 1, moved))
		done()
	})

	test('hover value: between steps 16px or more apart it glides from step to step, and with no room above it sits below the track', async ({
		page,
	}) => {
		const done = await open(page, 'steps')
		const quarters = thumb(page, 'Quarters')
		const tip = part(quarters, 'slider-tooltip')
		const control = await box(part(quarters, 'slider-control'))
		const y = control.y + control.height / 2
		const usable = control.width - 20
		const at = (value: number) => control.x + 10 + (value / 100) * usable
		// The first step a hover shows is placed, not glided to.
		await page.mouse.move(at(25), y)
		await expect(tip).toHaveText('25')
		await expect(tip).not.toHaveAttribute('data-glide')
		expect(await css(tip, 'transition-property')).toBe('none')
		// The next one glides there on the fast spring.
		await page.mouse.move(at(50), y)
		await expect(tip).toHaveText('50')
		await expect(tip).toHaveAttribute('data-glide', '')
		expect(await css(tip, 'transition-property')).toBe('left')
		expect(await css(tip, 'transition-timing-function')).toContain('linear(')
		await expect
			.poll(async () => {
				const b = await box(tip.locator('span'))
				return Math.abs(b.x + b.width / 2 - at(50))
			})
			.toBeLessThan(1)
		// Leaving ends the session: the next hover places its bubble again.
		await page.mouse.move(0, 0)
		await page.mouse.move(at(75), y)
		await expect(tip).toHaveText('75')
		await expect(tip).not.toHaveAttribute('data-glide')
		await page.mouse.move(0, 0)
		// Steps closer than 16px keep the bubble that follows the pointer.
		await openStory(page, story('compact'))
		const value = thumb(page, 'Value')
		const dense = part(value, 'slider-tooltip')
		const c = await box(part(value, 'slider-control'))
		await page.mouse.move(c.x + c.width * 0.4, c.y + 18)
		await page.mouse.move(c.x + c.width * 0.6, c.y + 18)
		await expect(dense.locator('div')).toHaveAttribute('data-shown', '')
		await expect(dense).not.toHaveAttribute('data-glide')
		await expect(dense).not.toHaveAttribute('data-flip')
		// At the viewport's top edge the gliding bubble flips below the track,
		// clear of it.
		await openStory(page, story('steps'))
		await rootOf(thumb(page, 'Quarters')).evaluate((slider) => {
			const host = slider.parentElement!
			host.style.cssText += ';position:fixed;top:2px;left:40px'
		})
		const top = await box(part(quarters, 'slider-control'))
		const ty = top.y + top.height / 2
		const tx = (value: number) => top.x + 10 + (value / 100) * (top.width - 20)
		await page.mouse.move(tx(25), ty)
		await page.mouse.move(tx(50), ty)
		await expect(tip).toHaveAttribute('data-flip', '')
		await expect.poll(() => css(tip.locator('div'), 'opacity')).toBe('1')
		const pill = await box(shape(quarters))
		const below = await box(tip.locator('span'))
		expect(below.y).toBeGreaterThanOrEqual(pill.y + pill.height)
		done()
	})

	test('a value list sits at its numeric places: thumb, fill and dots; presses snap to the nearest entry; the value is the entry', async ({
		page,
	}) => {
		const done = await open(page, 'non-uniform-steps')
		const rating = thumb(page, 'Rating')
		const list = [0.1, 0.5, 0.7, 1.1, 1.3]
		const at = (v: number) => (v - 0.1) / 1.2
		// The track is read where each check runs: the value beside it takes
		// its width from the font, which may still be arriving at first.
		await page.evaluate(() => document.fonts.ready)
		const track = await box(part(rating, 'slider-track'))
		const placed = async (v: number) => {
			await settled(rating)
			const now = await box(part(rating, 'slider-track'))
			near((await center(knob(rating))).x, now.x + at(v) * now.width)
			const fill = await box(part(rating, 'slider-indicator'))
			near(fill.x + fill.width, now.x + at(v) * now.width + 1)
		}
		await expect(rating).toHaveValue('0.7')
		await placed(0.7)
		// One dot per entry, at its value's place, hidden under the fill.
		const dots = part(rating, 'slider-step')
		await expect(dots).toHaveCount(5)
		for (const [i, v] of list.entries()) {
			const dot = await center(dots.nth(i))
			near(dot.x, track.x + at(v) * track.width)
		}
		expect(await css(dots.nth(1), 'opacity')).toBe('0')
		expect(await css(dots.nth(3), 'opacity')).toBe('0.3')
		// The halfway point between 0.1 and 0.5 is 0.3, at 1/6 of the travel.
		const press = async (fraction: number) =>
			page.mouse.click(
				track.x + fraction * track.width,
				track.y + track.height / 2,
			)
		await press(0.15)
		await expect(rating).toHaveValue('0.1')
		await placed(0.1)
		await press(0.19)
		await expect(rating).toHaveValue('0.5')
		await placed(0.5)
		await expect(rating).toHaveAttribute('aria-valuetext', '0.5 A')
		await expect(hiddenInput(rating)).toHaveValue('0.5')
		// A drag lands on entries only.
		await dragThumb(page, rating, track.width * 0.45, 0, 8)
		await expect(rating).toHaveValue('1.1')
		await expect(part(rating, 'slider-value-text')).toHaveText('1.1 A')
		done()
	})

	test('an app key or pointer handler runs before UI SDK, and preventDefault() stops it', async ({
		page,
	}) => {
		const done = await open(page, 'native-props')
		const blocked = thumb(page, 'Blocked')
		await blocked.focus()
		for (const key of ['ArrowRight', 'End', 'PageUp']) {
			await page.keyboard.press(key)
			await expect(blocked).toHaveValue('30')
		}
		// A press on the thumb and on the track.
		await dragThumb(page, blocked, 60)
		await expect(blocked).toHaveValue('30')
		const track = await box(part(blocked, 'slider-track'))
		await page.mouse.click(
			track.x + track.width * 0.9,
			track.y + track.height / 2,
		)
		await expect(blocked).toHaveValue('30')
		await expect(page.locator('[data-readout="presses"]')).toHaveText('2')
		// An app handler that does not cancel sees the key, and UI SDK moves.
		const sync = thumb(page, 'Sync')
		await sync.focus()
		await page.keyboard.press('ArrowRight')
		await expect(page.locator('[data-readout="keys"]')).toHaveText('A')
		await expect(sync).toHaveValue('31')
		done()
	})

	test('a key press springs the thumb and the fill on the moderate spring token: its computed time, no delay, both bounds measured', async ({
		page,
	}) => {
		const done = await open(page, 'compact')
		const value = thumb(page, 'Value')
		const k = knob(value)
		const fill = part(value, 'slider-indicator')
		const travelMs = generatedMs('moderateSpringDuration')
		const travel = `${travelMs / 1000}s`
		const ring = `${generatedMs('fastSpringDuration') / 1000}s`
		expect(await css(k, 'transition-property')).toBe(
			'inset-inline-start, inset-inline-end, bottom, outline-color',
		)
		expect(await css(k, 'transition-duration')).toBe(
			`${travel}, ${travel}, ${travel}, ${ring}`,
		)
		expect(
			(await css(k, 'transition-delay')).split(', ').every((d) => d === '0s'),
		).toBe(true)
		expect(await css(k, 'transition-timing-function')).toMatch(/^linear\(0 0%,/)
		expect(await css(fill, 'transition-property')).toBe(
			'inset-inline-start, width, bottom, height',
		)
		expect(await css(fill, 'transition-duration')).toBe(travel)
		expect(await css(fill, 'transition-delay')).toBe('0s')
		await value.focus()
		const frames = await sampleThumb(page, () => page.keyboard.press('PageUp'))
		await expect(value).toHaveValue('35')
		const tolerance = 3 * frames.frameMs
		expect(frames.firstMove).toBeLessThanOrEqual(tolerance)
		expect(frames.settled).toBeGreaterThan(travelMs / 2)
		expect(frames.settled).toBeLessThanOrEqual(travelMs + tolerance)
		done()
	})

	test('a press on the track springs the knob to the point on the moderate token, then the drag follows the pointer', async ({
		page,
	}) => {
		const done = await open(page, 'compact')
		const value = thumb(page, 'Value')
		const root = rootOf(value)
		const k = knob(value)
		const travelMs = generatedMs('moderateSpringDuration')
		const track = await box(part(value, 'slider-track'))
		const y = track.y + track.height / 2
		const frames = await sampleThumb(page, async () => {
			await page.mouse.move(track.x + track.width * 0.9, y)
			await page.mouse.down()
		})
		await expect(value).toHaveValue('90')
		const tolerance = 3 * frames.frameMs
		expect(frames.firstMove).toBeLessThanOrEqual(tolerance)
		expect(frames.settled).toBeGreaterThan(travelMs / 2)
		expect(frames.settled).toBeLessThanOrEqual(travelMs + tolerance)
		near((await center(k)).x, track.x + track.width * 0.9, 1.5)
		// Once the spring has had its time, the drag tracks the pointer.
		await expect(root).not.toHaveAttribute('data-track-press')
		await expect(root).toHaveAttribute('data-dragging', '')
		expect(await css(k, 'transition-property')).toBe('outline-color')
		const half = (await stepPx(value)) / 2
		for (const dx of [-20, -40, -60]) {
			await page.mouse.move(track.x + track.width * 0.9 + dx, y)
			await page.evaluate(
				() => new Promise((ok) => requestAnimationFrame(() => ok(null))),
			)
			near((await center(k)).x, track.x + track.width * 0.9 + dx, half + 0.5)
		}
		await page.mouse.up()
		done()
	})

	test('a dragged thumb sits under the pointer on every frame, and the transitions are off while it drags', async ({
		page,
	}) => {
		const done = await open(page, 'compact')
		const value = thumb(page, 'Value')
		const root = rootOf(value)
		const k = knob(value)
		const start = await center(k)
		await page.mouse.move(start.x, start.y)
		await page.mouse.down()
		await page.mouse.move(start.x + 10, start.y)
		await expect(root).toHaveAttribute('data-dragging', '')
		await expect(root).not.toHaveAttribute('data-track-press')
		expect(await css(k, 'transition-property')).toBe('outline-color')
		expect(
			await css(part(value, 'slider-indicator'), 'transition-property'),
		).toBe('none')
		await page.mouse.up()
		await expect(root).not.toHaveAttribute('data-dragging')
		const half = (await stepPx(value)) / 2
		const worst = await dragThumb(page, value, 120, 0, 24)
		expect(worst).toBeLessThanOrEqual(half + 0.5)
		const back = await dragThumb(page, value, -90, 0, 18)
		expect(back).toBeLessThanOrEqual(half + 0.5)
		done()
	})

	test('a press on the track moves the nearest thumb there; a range thumb stops at its neighbour; the fill runs 1px past each knob', async ({
		page,
	}) => {
		const done = await open(page, 'range')
		const min = thumb(page, 'Minimum')
		const max = thumb(page, 'Maximum')
		await expect(min).toHaveValue('25')
		await expect(max).toHaveValue('75')
		const track = await box(part(min, 'slider-track'))
		await page.mouse.click(
			track.x + track.width * 0.9,
			track.y + track.height / 2,
		)
		await expect(max).toHaveValue('90')
		await expect(min).toHaveValue('25')
		await expect(max).toBeFocused()
		await settled(min)
		const fill = await box(part(min, 'slider-indicator'))
		const a = await center(knob(min))
		const b = await center(knob(max))
		near(fill.x, a.x + 1)
		near(fill.x + fill.width, b.x + 1)
		await dragThumb(page, min, track.width)
		await expect(min).toHaveValue('90')
		await expect(max).toHaveValue('90')
		done()
	})

	test('minStepsBetweenThumbs holds a range apart for keys and the pointer; largeStep moves Page keys; onValueCommit once per gesture', async ({
		page,
	}) => {
		const done = await open(page, 'min-gap')
		const min = thumb(page, 'Price minimum')
		const max = thumb(page, 'Price maximum')
		const readout = page.locator('[data-readout="slider"]')
		const end = page.locator('[data-readout="slider-end"]')
		await min.focus()
		for (let i = 0; i < 5; i++) await page.keyboard.press('ArrowRight')
		await expect(readout).toHaveText('40–60')
		await expect(end).toHaveText('40–60')
		await page.keyboard.press('Home')
		await expect(readout).toHaveText('0–60')
		await dragThumb(page, min, (await box(part(min, 'slider-track'))).width)
		await expect(readout).toHaveText('40–60')
		await max.focus()
		await page.keyboard.press('PageUp')
		await expect(readout).toHaveText('40–90')
		done()
	})

	test('onValueCommit runs once per drag and once per key, onValueChange on every step', async ({
		page,
	}) => {
		const done = await open(page, 'commit')
		const brightness = thumb(page, 'Brightness')
		const commits = page.locator('[data-readout="commits"]')
		const changes = page.locator('[data-readout="changes"]')
		await dragThumb(page, brightness, 60, 0, 10)
		await expect(commits).toHaveText(/^\d+ drag$/)
		expect(Number(await changes.textContent())).toBeGreaterThan(1)
		// The row's line springs to each snapped value: a press on it lands on
		// it once it rests (a press beside it is a track press).
		await settled(brightness)
		const c = await center(knob(brightness))
		await page.mouse.click(c.x, c.y)
		await expect(commits).toHaveText(/^\d+ drag$/)
		await brightness.focus()
		await page.keyboard.press('ArrowLeft')
		await expect(commits).toHaveText(/^\d+ drag, \d+ step-key$/)
		done()
	})

	test('a canceled pointer ends the drag where it was', async ({ page }) => {
		const done = await open(page, 'compact')
		const value = thumb(page, 'Value')
		const root = rootOf(value)
		const start = await center(knob(value))
		await page.mouse.move(start.x, start.y)
		await page.mouse.down()
		await page.mouse.move(start.x + 40, start.y, { steps: 4 })
		await expect(root).toHaveAttribute('data-dragging', '')
		const during = await value.inputValue()
		await knob(value).dispatchEvent('pointercancel', {
			pointerId: 1,
			pointerType: 'mouse',
			isPrimary: true,
		})
		await expect(root).not.toHaveAttribute('data-dragging')
		await page.mouse.move(start.x + 120, start.y, { steps: 4 })
		await page.mouse.up()
		await expect(value).toHaveValue(during)
		done()
	})

	test('vertical: the bottom is the minimum, the fill grows upward, a drag up increases it', async ({
		page,
	}) => {
		const done = await open(page, 'vertical')
		const bass = thumb(page, 'Bass')
		const pill = await box(shape(bass))
		expect(pill.width).toBe(18)
		expect(pill.height).toBeGreaterThan(100)
		const fill = await box(part(bass, 'slider-indicator'))
		near(fill.y + fill.height, pill.y + pill.height - 1)
		await bass.focus()
		await page.keyboard.press('Home')
		await settled(bass)
		const low = await center(knob(bass))
		await page.keyboard.press('End')
		await settled(bass)
		expect((await center(knob(bass))).y).toBeLessThan(low.y - 80)
		await page.keyboard.press('Home')
		await settled(bass)
		const half = (await box(part(bass, 'slider-track'))).height / 200
		const worst = await dragThumb(page, bass, 0, -60, 12)
		expect(Number(await bass.inputValue())).toBeGreaterThan(30)
		expect(worst).toBeLessThanOrEqual(half + 0.5)
		const band = thumb(page, 'Band minimum')
		const dots = part(band, 'slider-step')
		await expect(dots).toHaveCount(11)
		const t = await box(part(band, 'slider-track'))
		const first = await center(dots.first())
		const last = await center(dots.last())
		near(first.x, t.x + t.width / 2)
		near(first.y, t.y + t.height)
		near(last.y, t.y)
		done()
	})

	test('right to left: the minimum is on the right, the fill runs from the right, a drag toward the start increases it', async ({
		page,
	}) => {
		const done = await open(page, 'rtl')
		const volume = thumb(page, 'الصوت')
		const pill = await box(shape(volume))
		const k = await center(knob(volume))
		expect(k.x).toBeGreaterThan(pill.x + pill.width / 2)
		const fill = await box(part(volume, 'slider-indicator'))
		near(fill.x + fill.width, pill.x + pill.width - 1)
		await dragThumb(page, volume, -60)
		expect(Number(await volume.inputValue())).toBeGreaterThan(30)
		done()
	})

	test('showSteps draws a dot per step, hidden under the fill, growing while the slider is hovered', async ({
		page,
	}) => {
		const done = await open(page, 'steps')
		const quarters = thumb(page, 'Quarters')
		const dots = part(quarters, 'slider-step')
		await expect(dots).toHaveCount(5)
		expect(await css(dots.first(), 'opacity')).toBe('0')
		expect(await css(dots.last(), 'opacity')).toBe('0.3')
		expect(await css(dots.last(), 'width')).toBe('4px')
		await part(quarters, 'slider-control').hover()
		await expect.poll(() => css(dots.last(), 'width')).toBe('5px')
		await expect(part(thumb(page, 'Tenths'), 'slider-step')).toHaveCount(11)
		done()
	})

	test('disabled: faded, out of reach, never moves or edits', async ({
		page,
	}) => {
		const done = await open(page, 'disabled')
		const locked = thumb(page, 'Locked')
		await expect(locked).toBeDisabled()
		expect(await css(rootOf(locked), 'opacity')).toBe('0.5')
		const track = await box(part(locked, 'slider-track'))
		await page.mouse.click(
			track.x + track.width * 0.9,
			track.y + track.height / 2,
		)
		await dragThumb(page, locked, -80)
		await expect(locked).toHaveValue('50')
		done()
	})

	test('read-only: focusable, while keys, presses and drags change nothing', async ({
		page,
	}) => {
		const done = await open(page, 'read-only')
		const volume = thumb(page, 'Volume')
		const changes = page.locator('[data-readout="slider-changes"]')
		await volume.focus()
		await expect(volume).toBeFocused()
		await expect(volume).toHaveAttribute('aria-readonly', 'true')
		for (const key of [
			'ArrowUp',
			'ArrowDown',
			'ArrowRight',
			'Shift+ArrowUp',
			'End',
		])
			await page.keyboard.press(key)
		const row = await box(shape(volume))
		await page.mouse.click(row.x + row.width * 0.9, row.y + row.height / 2)
		await dragThumb(page, volume, -80)
		await expect(volume).toHaveValue('40')
		await expect(changes).toHaveText('0')
		done()
	})

	test("labelling from outside: UI SDK's Field and FieldLabel name the thumb and focus it", async ({
		page,
	}) => {
		const done = await open(page, 'field')
		const brightness = thumb(page, 'Brightness')
		await expect(brightness).toHaveCount(1)
		await page.getByText('Brightness', { exact: true }).click()
		await expect(brightness).toBeFocused()
		done()
	})

	test('form: a range submits start/end, a value its number, form= joins from outside; Reset restores', async ({
		page,
	}) => {
		const done = await open(page, 'form')
		const submitted = page.locator('[data-readout="submitted"]')
		const reason = page.locator('[data-readout="reason"]')
		const save = page.getByRole('button', { name: 'Save' })
		await save.click()
		await expect(submitted).toHaveText('price=200/800&rating=3&distance=25')
		const min = thumb(page, 'Price minimum')
		await min.focus()
		await page.keyboard.press('ArrowRight')
		await expect(reason).toHaveText('step-key')
		await thumb(page, 'Distance').focus()
		await page.keyboard.press('End')
		await save.click()
		await expect(submitted).toHaveText('price=210/800&rating=3&distance=100')
		await page.getByRole('button', { name: 'Reset' }).click()
		await expect(reason).toHaveText('reset')
		await expect(min).toHaveValue('200')
		await expect(thumb(page, 'Distance')).toHaveValue('25')
		// A slider always has a value: required never blocks.
		await expect(rootOf(thumb(page, 'Minimum rating'))).toHaveAttribute(
			'data-required',
			'',
		)
		await save.click()
		await expect(submitted).toHaveText('price=200/800&rating=3&distance=25')
		done()
	})

	test('a disabled <fieldset> disables its sliders: look, focus, presses and the form', async ({
		page,
	}) => {
		const done = await open(page, 'fieldset')
		const gain = thumb(page, 'Gain')
		const mix = thumb(page, 'Mix minimum')
		const submitted = page.locator('[data-readout="submitted"]')
		const save = page.getByRole('button', { name: 'Save' })
		for (const input of [gain, mix]) {
			await expect(input).toBeDisabled()
			await expect(rootOf(input)).toHaveAttribute('data-disabled', '')
			expect(await css(rootOf(input), 'opacity')).toBe('0.5')
		}
		const track = await box(part(gain, 'slider-track'))
		await page.mouse.click(
			track.x + track.width * 0.9,
			track.y + track.height / 2,
		)
		await expect(gain).toHaveValue('30')
		await save.click()
		await expect(submitted).toHaveText('nothing')
		await page.getByRole('button', { name: 'Enable' }).click()
		await expect(gain).toBeEnabled()
		await expect.poll(() => css(rootOf(gain), 'opacity')).toBe('1')
		await page.mouse.click(
			track.x + track.width * 0.9,
			track.y + track.height / 2,
		)
		await expect(gain).toHaveValue('90')
		await save.click()
		await expect(submitted).toHaveText('gain=90&mix=10/90')
		done()
	})

	test('controller: buttons outside set and focus it, with the imperative reason', async ({
		page,
	}) => {
		const done = await open(page, 'controller')
		const volume = thumb(page, 'Volume')
		const value = page.locator('[data-readout="value"]')
		const reason = page.locator('[data-readout="reason"]')
		await page.getByRole('button', { name: 'Louder' }).click()
		await expect(value).toHaveText('50')
		await expect(reason).toHaveText('imperative')
		await expect(volume).toHaveValue('50')
		await page.getByRole('button', { name: 'Mute' }).click()
		await expect(volume).toHaveValue('0')
		await page.getByRole('button', { name: 'Focus' }).click()
		await expect(volume).toBeFocused()
		await page.keyboard.press('ArrowRight')
		await expect(reason).toHaveText('step-key')
		done()
	})

	test('a color rail: no fill, the gradient on the pill, the knob in its color with an edge', async ({
		page,
	}) => {
		const done = await open(page, 'rail')
		const hue = thumb(page, 'Hue')
		await expect(part(hue, 'slider-indicator')).toHaveCount(0)
		expect(await css(shape(hue), 'background-image')).toMatch(
			/^linear-gradient/,
		)
		expect(await css(knob(hue), 'background-color', '::before')).toBe(
			'rgb(0, 170, 255)',
		)
		expect(await css(knob(hue), 'border-top-width', '::before')).toBe('1px')
		await hue.focus()
		await page.keyboard.press('End')
		await expect(page.locator('[data-readout="hue"]')).toHaveText('360')
		await expect
			.poll(() => css(knob(hue), 'background-color', '::before'))
			.toBe('rgb(255, 0, 0)')
		done()
	})

	test('names: a label names one thumb, a range names its group and thumbs, aria-label names a bare one', async ({
		page,
	}) => {
		const done = await open(page, 'form')
		await expect(thumb(page, 'Minimum rating')).toHaveCount(1)
		const min = thumb(page, 'Price minimum')
		await expect(rootOf(min)).toHaveAccessibleName('Price')
		await expect(rootOf(min)).toHaveAttribute('role', 'group')
		await expect(thumb(page, 'Price maximum')).toHaveCount(1)
		await openStory(page, story('rail'))
		await expect(thumb(page, 'Hue')).toHaveCount(1)
		await expect(page.getByRole('group', { name: 'Hue' })).toHaveCount(1)
		done()
	})

	test('native attributes and handlers reach the group; render changes its element', async ({
		page,
	}) => {
		const done = await open(page, 'native-props')
		const sync = thumb(page, 'Sync')
		const root = rootOf(sync)
		await expect(root).toHaveAttribute('id', 'native-slider')
		await expect(root).toHaveAttribute('data-testid', 'native-slider')
		expect(await css(root, 'margin-inline-start')).toBe('4px')
		await expect(root).toHaveAttribute('class', /slider__sliderStyles\.root|x/)
		await sync.focus()
		await page.keyboard.press('ArrowRight')
		await expect(page.locator('[data-readout="keys"]')).toHaveText('A')
		await expect(sync).toHaveValue('31')
		const rendered = thumb(page, 'Rendered')
		await expect(rootOf(rendered)).toHaveCount(1)
		await expect(page.getByTestId('rendered-slider')).toHaveAttribute(
			'data-slot',
			'slider',
		)
		expect(
			await page.getByTestId('rendered-slider').evaluate((el) => el.tagName),
		).toBe('SECTION')
		done()
	})

	test('reduced motion: the thumb and the fill jump, the ring still fades', async ({
		page,
	}) => {
		await page.emulateMedia({ reducedMotion: 'reduce' })
		const done = await open(page, 'compact')
		const value = thumb(page, 'Value')
		expect(await css(knob(value), 'transition-property')).toBe('outline-color')
		expect(
			await css(part(value, 'slider-indicator'), 'transition-property'),
		).toBe('none')
		// The value bubbles fade without the lift.
		const bubble = part(value, 'slider-tooltip').locator('div')
		expect(await css(bubble, 'transform')).toBe('none')
		expect(await css(bubble, 'transition-property')).toBe('opacity, transform')
		done()
	})

	test.describe('in forced colors', () => {
		test.use({ forcedColors: 'active' })

		test('the knob, the fill and the pill take system colors, focus an outline', async ({
			page,
		}) => {
			const done = await open(page, 'compact')
			expect(
				await page.evaluate(
					() => matchMedia('(forced-colors: active)').matches,
				),
			).toBe(true)
			const value = thumb(page, 'Value')
			const k = knob(value)
			const fill = part(value, 'slider-indicator')
			const pill = shape(value)
			const canvas = await page.evaluate(
				() => getComputedStyle(document.body).backgroundColor,
			)
			const knobColor = await css(k, 'background-color', '::before')
			const fillColor = await css(fill, 'background-color')
			expect(knobColor).not.toBe(canvas)
			expect(fillColor).not.toBe(canvas)
			expect(fillColor).not.toBe(knobColor)
			// The fill is the system Highlight, the knob CanvasText.
			const system = (color: string) =>
				page.evaluate((value) => {
					const probe = document.createElement('div')
					probe.style.backgroundColor = value
					document.body.append(probe)
					const resolved = getComputedStyle(probe).backgroundColor
					probe.remove()
					return resolved
				}, color)
			expect(fillColor).toBe(await system('Highlight'))
			expect(knobColor).toBe(await system('CanvasText'))
			expect(await css(pill, 'border-top-style')).toBe('solid')
			await page.keyboard.press('Tab')
			await expect(value).toBeFocused()
			await expect.poll(() => css(k, 'outline-color')).not.toBe(knobColor)
			expect(await css(k, 'outline-style')).toBe('solid')
			done()
		})
	})

	test('unmounting leaves no slider alive', async ({ page }) => {
		const done = await open(page, 'range')
		await skipOnDevServer(page)
		await dragThumb(page, thumb(page, 'Minimum'), 40)
		for (let round = 0; round < 10; round++) {
			await switchStory(page, 'fluid-button--variants')
			await page.waitForFunction(
				() => !document.querySelector('[data-slot="slider"]'),
			)
			await switchStory(page, story('range'))
			await page.waitForFunction(
				() => !!document.querySelector('[data-slot="slider"]'),
			)
		}
		await switchStory(page, 'fluid-button--variants')
		await page.waitForFunction(
			() => !document.querySelector('[data-slot="slider"]'),
		)
		await expect
			.poll(() => detachedElements(page, '[data-slot^="slider"]'))
			.toBe(0)
		done()
	})

	test('the leak check sees a slider something still holds', async ({
		page,
	}) => {
		await openStory(page, story('range'))
		await skipOnDevServer(page)
		await page.evaluate(() => {
			;(globalThis as { held?: Element | null }).held = document.querySelector(
				'[data-slot="slider"]',
			)
		})
		await switchStory(page, 'fluid-button--variants')
		await page.waitForFunction(
			() => !document.querySelector('[data-slot="slider"]'),
		)
		expect(await detachedElements(page, '[data-slot="slider"]')).toBe(1)
	})

	// Touch: a finger drags a thumb the way a mouse does. UI SDK writes
	// `touch-action: none` on the control and Glaze keeps it, so the page never
	// takes the gesture as a pan, which would cancel the pointer mid-drag.
	test.describe('touch', () => {
		test.use({ hasTouch: true })

		test('a tap leaves no hover band or bubble on either slider design', async ({
			page,
		}) => {
			const done = await open(page, 'compact')
			for (const [id, name] of [
				['compact', 'Value'],
				['value-display', 'Zoom'],
				['default', 'Roundness'],
				['default-scrubber', 'Volume'],
			] as const) {
				if (id !== 'compact') await openStory(page, story(id))
				const value = thumb(page, name)
				const control = part(value, 'slider-control')
				const before = await value.inputValue()
				const rect = await box(control)
				await page.touchscreen.tap(
					rect.x + rect.width * 0.8,
					rect.y + rect.height / 2,
				)
				await expect(value).not.toHaveValue(before)
				await settled(value)
				await expect(part(value, 'slider-preview')).toHaveCSS('opacity', '0')
				await expect(part(value, 'slider-tooltip').locator('div')).toHaveCSS(
					'opacity',
					'0',
				)
			}
			done()
		})

		test('a finger drag moves the thumb with no pointercancel, and the page does not scroll', async ({
			page,
		}) => {
			const done = await open(page, 'compact')
			const value = thumb(page, 'Value')
			const types: string[] = []
			await page.exposeFunction('logPointer', (type: string) =>
				types.push(type),
			)
			await page.evaluate(() => {
				for (const type of ['pointerdown', 'pointercancel'])
					window.addEventListener(
						type,
						(event) =>
							(
								window as unknown as { logPointer: (type: string) => void }
							).logPointer(
								`${event.type}:${(event as PointerEvent).pointerType}`,
							),
						true,
					)
			})
			expect(await css(part(value, 'slider-control'), 'touch-action')).toBe(
				'none',
			)
			const start = await center(knob(value))
			const cdp = await page.context().newCDPSession(page)
			const touch = (
				type: 'touchStart' | 'touchMove' | 'touchEnd',
				x?: number,
				y?: number,
			) =>
				cdp.send('Input.dispatchTouchEvent', {
					type,
					touchPoints: x === undefined ? [] : [{ x, y: y ?? start.y }],
				})
			// A finger never shows the hover preview or the hover value.
			await page.evaluate(() => {
				const w = window as unknown as { previewed: boolean }
				w.previewed = false
				new MutationObserver(() => {
					if (document.querySelector('[data-shown]')) w.previewed = true
				}).observe(document.body, { attributes: true, subtree: true })
			})
			const scroll = await page.evaluate(() => scrollY)
			await touch('touchStart', start.x)
			for (let i = 1; i <= 10; i++)
				await touch('touchMove', start.x + i * 10, start.y + i * 3)
			await touch('touchEnd')
			// A tap on the track: a finger never shows the hover preview.
			const pill = await box(part(value, 'slider-control'))
			await touch('touchStart', pill.x + pill.width * 0.8, pill.y + 18)
			await touch('touchEnd')
			await cdp.detach()
			expect(Number(await value.inputValue())).toBeGreaterThan(70)
			expect(types).toContain('pointerdown:touch')
			expect(types).not.toContain('pointercancel:touch')
			expect(await page.evaluate(() => scrollY)).toBe(scroll)
			expect(
				await page.evaluate(
					() => (window as unknown as { previewed: boolean }).previewed,
				),
			).toBe(false)
			done()
		})
	})
})

// A value list (`steps`): any strictly increasing finite numbers, on a seeded
// set of generated lists plus the review's three. Each entry sits at its numeric
// place; keys walk entries; a press takes the entry nearest the pointer; the
// value, callbacks and form value are the entry itself (identity, compared as
// JSON, which round-trips a double exactly); `aria-valuenow` is the native
// range input, which holds 15 significant digits.
test.describe('Slider value lists', () => {
	/** Mulberry32: a small seeded generator, so a failure replays. */
	const random = (seed: number) => () => {
		seed = (seed + 0x6d2b79f5) | 0
		let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
		t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
		return ((t ^ (t >>> 14)) >>> 0) / 4294967296
	}
	const sortUnique = (list: number[]) =>
		[...new Set(list.filter(Number.isFinite))].sort((a, b) => a - b)

	const review = [
		[0, 0.1, 0.25, 1 / 3, 1],
		[0, 1e-7, 2e-7, 1],
		[0, 0.1, 0.2, 0.1 + 0.2, 1],
	]
	function generate(seed: number) {
		const r = random(seed)
		const lists: number[][] = []
		const sizes = [2, 3, 5, 17, 100, 1000]
		const kinds = ['uniform', 'clustered', 'decimals'] as const
		for (let i = 0; i < 18; i++) {
			const n = sizes[i % sizes.length]!
			const kind = kinds[i % kinds.length]!
			// Magnitudes from tiny to huge, some lists across zero.
			const scale = 10 ** [-300, -12, -7, 0, 0, 3, 12, 300][i % 8]!
			const shift = r() < 0.4 ? -scale * r() * 2 : 0
			let list: number[]
			if (kind === 'uniform')
				list = Array.from({ length: n }, () => shift + r() * scale)
			else if (kind === 'clustered') {
				// Dense clusters far apart: gaps many orders of magnitude apart.
				list = Array.from({ length: n }, (_, j) => {
					const cluster = j % 3
					return shift + (cluster + r() * 1e-6) * scale
				})
			} else {
				// Repeated decimal sums, which drift off any decimal grid.
				let v = shift
				list = Array.from({ length: n }, () => (v += 0.1 * scale))
			}
			list = sortUnique(list)
			if (list.length >= 2) lists.push(list)
		}
		return lists
	}

	async function apply(
		page: Page,
		steps: number[],
		value: number | number[],
		flags: { controlled?: boolean; vertical?: boolean; rtl?: boolean } = {},
	) {
		await page.locator('input[name="steps"]').fill(JSON.stringify(steps))
		await page.locator('input[name="value"]').fill(JSON.stringify(value))
		const labels = {
			controlled: 'Controlled',
			vertical: 'Vertical',
			rtl: 'Right to left',
		} as const
		for (const flag of ['controlled', 'vertical', 'rtl'] as const)
			await page
				.getByRole('checkbox', { name: labels[flag] })
				.setChecked(flags[flag] ?? false)
		await page.getByRole('button', { name: 'Apply' }).click()
		await expect(page.locator('[data-readout="changes"]')).toHaveText('[]')
	}
	const log = async (page: Page, name: 'changes' | 'commits') =>
		JSON.parse(
			(await page.locator(`[data-readout="${name}"]`).textContent())!,
		) as string[]
	/** The thumb's center as a fraction of the track, along its axis. */
	const placeOf = async (input: Locator, vertical: boolean) => {
		const track = await box(part(input, 'slider-track'))
		const at = await center(knob(input))
		const rtl = await input.evaluate(
			(el) => getComputedStyle(el).direction === 'rtl',
		)
		const f = vertical
			? (track.y + track.height - at.y) / track.height
			: (at.x - track.x) / track.width
		return {
			f: rtl && !vertical ? 1 - f : f,
			length: vertical ? track.height : track.width,
		}
	}
	/** What the slider shows and submits for `value`, the entry itself. */
	async function expectEntry(
		input: Locator,
		value: number,
		steps: number[],
		vertical = false,
	) {
		const span = steps.at(-1)! - steps[0]!
		// The native range input (what assistive technology reads as the value
		// now) holds a decimal of 15 significant digits, rounded on its step
		// from `min`: the entry to that precision.
		// UI SDK writes the input's `min` and `max` at 100 decimals at most, so
		// a list of numbers under 1e-90 has no native value to read (record,
		// Gaps); the thumb and the callbacks still carry the entry.
		const tiny = steps.some((v) => v !== 0 && Math.abs(v) < 1e-90)
		const now = Number(await input.inputValue())
		if (!tiny)
			expect(Math.abs(now - value)).toBeLessThanOrEqual(
				Math.abs(value) * 1e-14 + span * 1e-15,
			)
		// The form value: the entry as JavaScript writes it (a range joins its
		// ends with "/", checked in the range test).
		const form = rootOf(input).locator(':scope > [data-slot="slider-input"]')
		const thumbs = rootOf(input).locator('[data-slot="slider-thumb"]')
		if ((await thumbs.count()) === 1)
			expect(await form.inputValue()).toBe(String(value))
		await settled(input)
		const { f, length } = await placeOf(input, vertical)
		near(f * length, ((value - steps[0]!) / span) * length, 1)
	}

	test('any list: places, keys, presses and the exact entry in the value, both callbacks and the form', async ({
		page,
	}) => {
		test.setTimeout(300_000)
		const done = await open(page, 'value-list')
		const lists = [...review, ...generate(20261114)]
		const r = random(7)
		const slider = thumb(page, 'List')
		const keys = [
			'ArrowRight',
			'ArrowLeft',
			'ArrowUp',
			'ArrowDown',
			'PageUp',
			'PageDown',
			'Home',
			'End',
		]
		for (const [n, steps] of lists.entries()) {
			const span = steps.at(-1)! - steps[0]!
			let index = Math.floor(r() * steps.length)
			await apply(page, steps, steps[index]!)
			await expectEntry(slider, steps[index]!, steps)
			let changes = 0
			const check = async (moved: boolean, label: string) => {
				if (moved) changes++
				const seen = await log(page, 'changes')
				const committed = await log(page, 'commits')
				expect(seen.length, `${label} on list ${n}`).toBe(changes)
				expect(committed.length, `${label} on list ${n}`).toBe(changes)
				if (moved) {
					const json = JSON.stringify(steps[index])
					expect(seen.at(-1), `${label} on list ${n}`).toBe(json)
					expect(committed.at(-1)).toBe(json)
				}
				await expectEntry(slider, steps[index]!, steps)
			}
			// The review's lists walk every entry both ways.
			const walks = n < review.length ? steps.length * 2 : 6
			for (let k = 0; k < walks; k++) {
				const key =
					n < review.length
						? k < steps.length
							? 'ArrowRight'
							: 'ArrowLeft'
						: keys[Math.floor(r() * keys.length)]!
				const by = key.startsWith('Page') ? 10 : 1
				const up = ['ArrowRight', 'ArrowUp', 'PageUp'].includes(key)
				const next =
					key === 'Home'
						? 0
						: key === 'End'
							? steps.length - 1
							: Math.max(0, Math.min(steps.length - 1, index + (up ? by : -by)))
				const moved = next !== index
				index = next
				await slider.focus()
				await page.keyboard.press(key)
				await check(moved, key)
			}
			// Presses away from the thumb: the entry nearest the pointer.
			for (let k = 0; k < 3; k++) {
				const track = await box(part(slider, 'slider-track'))
				const knobAt = (await center(knob(slider))).x
				let x = Math.round(track.x + r() * track.width)
				if (Math.abs(x - knobAt) < 16)
					x = Math.round(x < knobAt ? knobAt + 20 : knobAt - 20)
				if (x < track.x || x > track.x + track.width) continue
				const at =
					steps[0]! +
					Math.max(0, Math.min(1, (x - track.x) / track.width)) * span
				const distances = steps.map((v) => Math.abs(v - at))
				const best = Math.min(...distances)
				const candidates = steps
					.map((_, i) => i)
					.filter((i) => distances[i]! - best <= span * 1e-9)
				await page.mouse.click(x, track.y + track.height / 2)
				// The click's commit has come once the press is over.
				await expect
					.poll(async () => (await log(page, 'commits')).length)
					.toBeGreaterThanOrEqual(changes)
				const seen = await log(page, 'changes')
				const got =
					seen.length > changes ? seen.at(-1)! : JSON.stringify(steps[index])
				const chosen = steps.findIndex((v) => JSON.stringify(v) === got)
				expect(candidates, `press on list ${n}`).toContain(chosen)
				await check(chosen !== index && ((index = chosen), true), 'press')
			}
		}
		done()
	})

	test('the review lists, a drag, ranges, vertical and right to left, and a controlled value off the list', async ({
		page,
	}) => {
		test.setTimeout(120_000)
		const done = await open(page, 'value-list')
		const slider = thumb(page, 'List')
		const keyFrom = async (
			steps: number[],
			from: number,
			key: string,
			to: number,
		) => {
			await apply(page, steps, from)
			await slider.focus()
			await page.keyboard.press(key)
			expect(await log(page, 'changes')).toEqual([JSON.stringify(to)])
			expect(await log(page, 'commits')).toEqual([JSON.stringify(to)])
		}
		// The review's three: each got stuck before.
		await keyFrom([0, 0.1, 0.25, 1 / 3, 1], 0.25, 'ArrowRight', 1 / 3)
		await keyFrom([0, 1e-7, 2e-7, 1], 0, 'ArrowRight', 1e-7)
		await keyFrom([0, 0.1, 0.2, 0.1 + 0.2, 1], 0.2, 'ArrowRight', 0.1 + 0.2)

		// A drag reports only entries, each once, and commits once at the end.
		const steps = [0, 0.1, 0.25, 1 / 3, 1]
		await apply(page, steps, 0)
		const track = await box(part(slider, 'slider-track'))
		const start = await center(knob(slider))
		await page.mouse.move(start.x, start.y)
		await page.mouse.down()
		await page.mouse.move(track.x + track.width * 0.95, start.y, { steps: 30 })
		await page.mouse.up()
		const seen = await log(page, 'changes')
		expect(seen.length).toBeGreaterThan(1)
		for (const [i, json] of seen.entries()) {
			expect(steps.map((v) => JSON.stringify(v))).toContain(json)
			if (i > 0) expect(json).not.toBe(seen[i - 1])
		}
		expect(seen.at(-1)).toBe('1')
		expect(await log(page, 'commits')).toEqual(['1'])

		// An edit is one user change: one change and one commit, the entry.
		await apply(page, steps, 0)
		await part(slider, 'slider-value-text').click()
		await expect(page.getByRole('spinbutton')).toBeFocused()
		await page.keyboard.type('0.3')
		await page.keyboard.press('Enter')
		expect(await log(page, 'changes')).toEqual([JSON.stringify(1 / 3)])
		expect(await log(page, 'commits')).toEqual([JSON.stringify(1 / 3)])

		// A form reset goes back to the default value, as one change.
		await apply(page, steps, 1 / 3)
		await slider.focus()
		await page.keyboard.press('End')
		await page.getByRole('button', { name: 'Reset' }).click()
		await expect
			.poll(() => log(page, 'changes'))
			.toEqual(['1', JSON.stringify(1 / 3)])
		await expectEntry(slider, 1 / 3, steps)

		// Vertical: up is up; right to left: ArrowLeft is up.
		await apply(page, steps, 0.1, { vertical: true })
		await expectEntry(slider, 0.1, steps, true)
		await slider.focus()
		await page.keyboard.press('ArrowUp')
		expect(await log(page, 'changes')).toEqual([JSON.stringify(0.25)])
		await expectEntry(slider, 0.25, steps, true)
		await apply(page, steps, 0.1, { rtl: true })
		await expectEntry(slider, 0.1, steps)
		await slider.focus()
		await page.keyboard.press('ArrowLeft')
		await page.keyboard.press('ArrowRight')
		await page.keyboard.press('ArrowRight')
		expect(await log(page, 'changes')).toEqual(
			[0.25, 0.1, 0].map((v) => JSON.stringify(v)),
		)

		// A range: each thumb walks entries and stops at its neighbour.
		await apply(page, steps, [0.1, 1 / 3])
		const low = thumb(page, 'List minimum')
		const high = thumb(page, 'List maximum')
		await low.focus()
		await page.keyboard.press('End')
		await page.keyboard.press('ArrowRight')
		await high.focus()
		await page.keyboard.press('ArrowRight')
		expect(await log(page, 'changes')).toEqual(
			[
				[1 / 3, 1 / 3],
				[1 / 3, 1],
			].map((v) => JSON.stringify(v)),
		)
		expect(await log(page, 'commits')).toHaveLength(2)
		await expectEntry(low, 1 / 3, steps)
		await expectEntry(high, 1, steps)
		await expect(
			rootOf(low).locator(':scope > [data-slot="slider-input"]'),
		).toHaveValue(`${1 / 3}/1`)

		// A controlled value off the list shows at its place; the next key and
		// press land on entries.
		const thirds = [0, 1 / 3, 1]
		await apply(page, thirds, 0.5, { controlled: true })
		await settled(slider)
		const { f } = await placeOf(slider, false)
		near(f, 0.5, 0.005)
		await slider.focus()
		await page.keyboard.press('ArrowRight')
		expect(await log(page, 'changes')).toEqual(['1'])
		await apply(page, thirds, 0.5, { controlled: true })
		await slider.focus()
		await page.keyboard.press('ArrowLeft')
		expect(await log(page, 'changes')).toEqual([JSON.stringify(1 / 3)])
		await apply(page, thirds, 0.5, { controlled: true })
		const rail = await box(part(slider, 'slider-track'))
		await page.mouse.click(rail.x + rail.width * 0.9, rail.y + rail.height / 2)
		await expect.poll(() => log(page, 'commits')).toEqual(['1'])
		expect(await log(page, 'changes')).toEqual(['1'])
		done()
	})
})

test.describe('Slider handlers', () => {
	test('the app handlers of the events UI SDK acts on capture at the group; the rest bubble after UI SDK', async ({
		page,
	}) => {
		const done = await open(page, 'native-props')
		const swapped = thumb(page, 'Swapped')
		await swapped.focus()
		await page.keyboard.press('ArrowRight')
		const k = await center(knob(swapped))
		await page.mouse.move(k.x, k.y)
		await page.mouse.down()
		await page.mouse.move(k.x + 20, k.y, { steps: 3 })
		await page.mouse.up()
		const phases = (await page
			.locator('[data-readout="phases"]')
			.textContent())!.split(' ')
		// Capturing (1) on the group for keyup and pointerdown; bubbling (3)
		// for moves and releases, which UI SDK does not skip.
		expect(phases).toEqual(
			expect.arrayContaining([
				'keyup:1:slider',
				'pointerdown:1:slider',
				'pointermove:3:slider',
				'pointerup:3:slider',
			]),
		)
		expect(
			phases.filter(
				(p) => !/^(keyup|pointerdown):1:|^(pointermove|pointerup):3:/.test(p),
			),
		).toEqual([])
		done()
	})

	test('an updated handler prop is the one called, and an unmounted slider calls none', async ({
		page,
	}) => {
		const done = await open(page, 'native-props')
		const swapped = thumb(page, 'Swapped')
		// The story counts each handler's runs on the group (`heard`).
		const heard = () =>
			rootOf(swapped).evaluate(
				(group) => (group as { heard?: object }).heard ?? {},
			)
		await swapped.focus()
		await page.keyboard.press('ArrowRight')
		expect(await heard()).toEqual({ a: 1 })
		await page.getByRole('button', { name: 'Use handler B' }).click()
		await swapped.focus()
		await page.keyboard.press('ArrowRight')
		await page.keyboard.press('ArrowRight')
		expect(await heard()).toEqual({ a: 1, b: 2 })
		// Hold the thumb's input, unmount, and send it a key.
		await swapped.evaluate((input) => {
			;(globalThis as { heldInput?: Element }).heldInput = input
		})
		await switchStory(page, 'fluid-button--variants')
		await page.waitForFunction(
			() => !document.querySelector('[data-slot="slider"]'),
		)
		const after = await page.evaluate(() => {
			const input = (globalThis as { heldInput?: Element }).heldInput!
			input.dispatchEvent(
				new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }),
			)
			return (input.closest('[data-slot="slider"]') as { heard?: object }).heard
		})
		expect(after).toEqual({ a: 1, b: 2 })
		done()
	})

	test('click-to-edit under an IME: Enter and Escape in a composition belong to it, not the edit', async ({
		page,
	}) => {
		const done = await open(page, 'format')
		const opacity = thumb(page, 'Opacity')
		await part(opacity, 'slider-value-text').click()
		const field = page.getByRole('spinbutton', { name: 'Edit Opacity' })
		await expect(field).toBeFocused()
		await page.keyboard.type('42')
		// Chrome reads the legacy `keyCode` from the event's init dictionary.
		const key = (init: {
			key: string
			isComposing?: boolean
			keyCode?: number
		}) =>
			field.evaluate((input, init) => {
				input.dispatchEvent(
					new KeyboardEvent('keydown', {
						bubbles: true,
						cancelable: true,
						...init,
					} as KeyboardEventInit),
				)
			}, init)
		await field.dispatchEvent('compositionstart', { data: '' })
		await key({ key: 'Enter', isComposing: true })
		await key({ key: 'Escape', isComposing: true })
		await expect(field).toBeFocused()
		await field.dispatchEvent('compositionend', { data: '' })
		// Safari's Enter that ends a composition: keyCode 229, after the end.
		await key({ key: 'Enter', keyCode: 229 })
		await expect(field).toBeFocused()
		await expect(opacity).toHaveValue('75')
		await page.keyboard.press('Enter')
		await expect(opacity).toHaveValue('42')
		// Escape outside a composition still cancels.
		await part(opacity, 'slider-value-text').click()
		await expect(field).toBeFocused()
		await page.keyboard.type('7')
		await page.keyboard.press('Escape')
		await expect(field).toHaveCount(0)
		await expect(opacity).toHaveValue('42')
		done()
	})
})

test.describe('composed from the layers', () => {
	test('the same thumb, value, keys, row press and hover preview as the pre-bound slider', async ({
		page,
	}) => {
		const done = await open(page, 'composed-from-the-layers')
		for (const name of ['Composed', 'Pre-bound']) {
			const input = thumb(page, name)
			await expect(input).toHaveValue('40')
			await expect(part(input, 'slider-step')).toHaveCount(11)
			await input.focus()
			await page.keyboard.press('ArrowRight')
			await expect(input).toHaveValue('50')
			await page.keyboard.press('Home')
			await expect(input).toHaveValue('0')
			// A press on the row lands on the nearest step.
			const control = part(input, 'slider-control')
			const box = (await control.boundingBox())!
			await page.mouse.click(box.x + box.width * 0.8, box.y + box.height / 2)
			await expect
				.poll(async () => Number(await input.inputValue()))
				.toBeGreaterThanOrEqual(70)
			// The hover preview (motion/slider) shows under a mouse and hides on leave.
			const band = part(input, 'slider-preview')
			await page.mouse.move(box.x + box.width * 0.3, box.y + box.height / 2)
			await expect(band).toHaveAttribute('data-shown', '')
			await page.mouse.move(box.x + box.width / 2, box.y - 60)
			await expect(band).not.toHaveAttribute('data-shown')
		}
		done()
	})
})
