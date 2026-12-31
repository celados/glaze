import type { Locator, Page } from '@playwright/test'

import { expect, test } from '@playwright/test'
import { readFileSync } from 'node:fs'

import { collectFindings, type Finding } from '../diagnostics/sweep'
import {
	expectMonotonicToward,
	expectNeverPasses,
	sampleTransitionFrames,
	springOvershoot,
} from '../transition-frames'
import { detachedElements, skipOnDevServer } from './leaks'
import { collectErrors, openStory, switchStory } from './story'

// Progress on UI SDK (docs/ui-sdk-migration/components/progress.md): the look,
// the fill's and the arc's motion, the sweeps and Glaze's layering. Roles,
// names and values are the conformance contract
// (tests/conformance/progress.contract.ts). Everything reads what a user or
// assistive technology observes (role, ARIA, computed style, geometry) or what
// the DOM contract lists (data-slot, data-indeterminate, data-complete).

const story = (name: string) => `fluid-progress--${name}`

type Globals = Record<string, string>

/** Opens a story, failing the test on page errors and Solid dev diagnostics. */
async function open(page: Page, name: string, globals: Globals = {}) {
	const errors = collectErrors(page)
	const findings: Finding[] = []
	collectFindings(page, () => name, findings)
	await openStory(page, story(name), globals)
	// Geometry (widths, positions) is read with the label font loaded.
	await page.evaluate(async () => {
		await document.fonts.ready
	})
	return () => {
		expect(errors).toEqual([])
		expect(findings).toEqual([])
	}
}

const bars = (page: Page) => page.getByRole('progressbar')
const track = (scope: Page | Locator) =>
	scope.locator('[data-slot="progress-track"]')
const fill = (scope: Page | Locator) =>
	scope.locator('div[data-slot="progress-indicator"]')
const arc = (scope: Page | Locator) =>
	scope.locator('circle[data-slot="progress-indicator"]')
const ring = (scope: Page | Locator) =>
	scope.locator('[data-slot="progress-track"] svg > circle:not([data-slot])')

const css = (target: Locator, property: string) =>
	target.evaluate(
		(node, name) => getComputedStyle(node).getPropertyValue(name),
		property,
	)
const box = async (target: Locator) => (await target.boundingBox())!

type Tempo = '1' | '5'

/**
 * A duration of the generated `motion` group at a Storybook tempo, in ms: at 1×
 * as scripts/generate-motion-tokens.mjs wrote it into
 * src/styles/tokens.stylex.ts, at 5× as it wrote the review theme
 * .storybook/motion-tempo.stylex.ts (`bun run lint` fails when either is
 * stale).
 */
function tokenMs(key: string, tempo: Tempo) {
	const file =
		tempo === '1'
			? '../../src/styles/tokens.stylex.ts'
			: '../../.storybook/motion-tempo.stylex.ts'
	const source = readFileSync(new URL(file, import.meta.url), 'utf8')
	const match = new RegExp(`\\b${key}: '([\\d.]+)(ms)?'`).exec(source)
	if (!match) throw new Error(`motion.${key} not found in ${file}`)
	return match[2] ? Number(match[1]) : Number(match[1]) * 1000
}

/** A computed `transition-duration` / `animation-duration` list, in ms. */
const durationsMs = (value: string) =>
	value.split(',').map((time) => {
		const trimmed = time.trim()
		return trimmed.endsWith('ms')
			? Number.parseFloat(trimmed)
			: Number.parseFloat(trimmed) * 1000
	})

type TimeEvent = {
	type: 'transitionstart' | 'transitionend'
	part: 'fill' | 'arc'
	property: string
	t: number
	duration: string
	delay: string
}

/**
 * Logs, with `performance.now()`, every transition the first fill and the first
 * arc start and end, with the computed duration and delay at that moment;
 * returns the page's frame interval (median of 20 frames). A start is the
 * transition's own start time on the document timeline, not the event's
 * dispatch, which a busy frame delays. The listeners are installed once per
 * page.
 */
async function startTimes(page: Page) {
	return page.evaluate(async () => {
		const w = window as unknown as {
			__times: TimeEvent[]
			__listening?: boolean
		}
		w.__times = []
		if (!w.__listening) listen()
		w.__listening = true
		const stamps: number[] = []
		await new Promise<void>((resolve) => {
			const tick = (t: number) => {
				stamps.push(t)
				if (stamps.length < 21) requestAnimationFrame(tick)
				else resolve()
			}
			requestAnimationFrame(tick)
		})
		const intervals = stamps
			.slice(1)
			.map((t, i) => t - stamps[i]!)
			.sort((a, b) => a - b)
		return intervals[10]!

		function listen() {
			const partOf = (node: EventTarget | null) => {
				const element = node as Element | null
				if (
					element ===
					document.querySelector('div[data-slot="progress-indicator"]')
				)
					return 'fill'
				if (
					element ===
					document.querySelector('circle[data-slot="progress-indicator"]')
				)
					return 'arc'
				return undefined
			}
			for (const type of ['transitionstart', 'transitionend'] as const)
				document.addEventListener(
					type,
					(event) => {
						const part = partOf(event.target)
						if (!part) return
						const target = event.target as Element
						w.__times.push({
							type,
							part,
							property: event.propertyName,
							t:
								type === 'transitionstart'
									? Number(
											target
												.getAnimations()
												.find(
													(animation) =>
														(animation as CSSTransition).transitionProperty ===
														event.propertyName,
												)?.startTime ?? performance.now(),
										)
									: performance.now(),
							duration: getComputedStyle(target).transitionDuration,
							delay: getComputedStyle(target).transitionDelay,
						})
					},
					true,
				)
		}
	})
}
const takeTimes = (page: Page) =>
	page.evaluate(() => {
		const w = window as unknown as { __times: TimeEvent[] }
		const times = w.__times
		w.__times = []
		return times
	})

/** One frame of an indeterminate progress taking a value. */
type Landing = { now: string | null; fill: number; arc: number; dash: string }

/** Samples a value of the page every animation frame until `stop`. */
async function startFrames(page: Page, read: string) {
	await page.evaluate((source) => {
		const w = window as unknown as {
			__frames: { t: number; v: number }[]
			__run: number
		}
		// oxlint-disable-next-line typescript/no-implied-eval -- rebuilds a probe serialized from the test into the page
		const reader = new Function(`return (${source})()`) as () => number
		w.__frames = []
		const run = (w.__run = (w.__run ?? 0) + 1)
		const tick = (t: number) => {
			if (w.__run !== run) return
			w.__frames.push({ t, v: reader() })
			requestAnimationFrame(tick)
		}
		requestAnimationFrame(tick)
	}, read)
}
const stopFrames = (page: Page) =>
	page.evaluate(() => {
		const w = window as unknown as {
			__frames: { t: number; v: number }[]
			__run: number
		}
		w.__run++
		return w.__frames
	})

/** The first fill's left edge relative to its track, as a share of the track. */
const fillShare = `() => {
	const fill = document.querySelector('div[data-slot="progress-indicator"]')
	const track = fill.parentElement
	const f = fill.getBoundingClientRect(), t = track.getBoundingClientRect()
	return Math.round(((f.right - t.left) / t.width) * 1000) / 10
}`
/**
 * The first arc's computed dash offset (hundredths of the ring left empty);
 * Chrome computes it as `calc(60px)`.
 */
const arcOffset = `() => parseFloat(getComputedStyle(document.querySelector('circle[data-slot="progress-indicator"]')).strokeDashoffset.replace('calc(', ''))`

test.describe('the bar', () => {
	test('a 6px capsule whose full-width fill is slid in by the value, in the ink', async ({
		page,
	}) => {
		const done = await open(page, 'linear')
		const bar = bars(page)
		await expect(bar).toHaveAttribute('aria-valuenow', '40')
		await expect(page.locator('[data-slot="progress-value"]')).toHaveText('40%')
		const t = await box(track(page))
		const f = await box(fill(page))
		expect(t.height).toBe(6)
		expect(t.width).toBe(320)
		// Never scaled: the fill is the track's size, moved by the remaining 60%.
		expect(f.width).toBeCloseTo(t.width, 1)
		expect(f.height).toBeCloseTo(t.height, 1)
		expect(f.x).toBeCloseTo(t.x - 0.6 * t.width, 1)
		expect(await css(track(page), 'border-radius')).not.toBe('0px')
		expect(await css(track(page), 'overflow')).toBe('hidden')
		// The fill is the root's ink; the track is the ink at 15%.
		const ink = await css(bar, 'color')
		expect(await css(fill(page), 'background-color')).toBe(ink)
		expect(await css(track(page), 'background-color')).toContain('oklab')
		// Label then value on one row above the capsule, the value muted.
		const label = await box(page.locator('[data-slot="progress-label"]'))
		const value = await box(page.locator('[data-slot="progress-value"]'))
		expect(label.y).toBe(value.y)
		expect(t.y).toBeGreaterThanOrEqual(label.y + label.height)
		expect(
			await css(page.locator('[data-slot="progress-value"]'), 'color'),
		).not.toBe(ink)
		expect(
			await css(
				page.locator('[data-slot="progress-value"]'),
				'font-variant-numeric',
			),
		).toBe('tabular-nums')
		done()
	})

	test('empty, partial and complete fill 0, 40 and 100% of the track', async ({
		page,
	}) => {
		const done = await open(page, 'linear-values')
		const shares = await fill(page).evaluateAll((fills) =>
			fills.map((f) => {
				const a = f.getBoundingClientRect()
				const b = f.parentElement!.getBoundingClientRect()
				return Math.round(((a.right - b.left) / b.width) * 100)
			}),
		)
		expect(shares).toEqual([0, 40, 100])
		await expect(bars(page).nth(2)).toHaveAttribute('data-complete', '')
		await expect(bars(page).nth(0)).toHaveAttribute('data-progressing', '')
		done()
	})

	test('orientation="vertical" stands the capsule up and fills it from the bottom', async ({
		page,
	}) => {
		const done = await open(page, 'vertical')
		await expect(bars(page)).toHaveAttribute('aria-valuenow', '40')
		const t = await box(track(page))
		const f = await box(fill(page))
		expect(t.width).toBe(6)
		expect(t.height).toBeGreaterThanOrEqual(96)
		expect(f.height).toBeCloseTo(t.height, 1)
		expect(f.y).toBeCloseTo(t.y + 0.6 * t.height, 1)
		// Label, capsule and value stacked and centered.
		const label = await box(page.locator('[data-slot="progress-label"]'))
		const value = await box(page.locator('[data-slot="progress-value"]'))
		expect(label.y + label.height).toBeLessThanOrEqual(t.y)
		expect(value.y).toBeGreaterThanOrEqual(t.y + t.height)
		expect(t.x + t.width / 2).toBeCloseTo(label.x + label.width / 2, 0)
		done()
	})

	test('right to left the fill comes in from the right', async ({ page }) => {
		const done = await open(page, 'rtl')
		const t = await box(track(page).first())
		const f = await box(fill(page).first())
		expect(f.width).toBeCloseTo(t.width, 1)
		expect(f.x).toBeCloseTo(t.x + 0.6 * t.width, 1)
		done()
	})
})

test.describe('the ring', () => {
	test("on the Spinner's box: a ring in the ink at 15% and an arc in the ink as long as the value", async ({
		page,
	}) => {
		const done = await open(page, 'circular')
		await expect(bars(page)).toHaveCount(3)
		await expect(bars(page).nth(0)).toHaveAttribute('aria-valuenow', '0')
		await expect(bars(page).nth(2)).toHaveAttribute('data-complete', '')
		const ink = await css(bars(page).first(), 'color')
		for (const index of [0, 1, 2]) {
			const root = bars(page).nth(index)
			const b = await box(track(root))
			// The density's control height (36px at the default size).
			expect(b.width).toBe(36)
			expect(b.height).toBe(36)
			expect(await css(arc(root), 'stroke')).toBe(ink)
			expect(await css(arc(root), 'stroke-linecap')).toBe('round')
			expect(await css(arc(root), 'stroke-width')).toBe('3px')
			expect(await css(ring(root), 'stroke')).toContain('oklab')
		}
		// The dash offset leaves 100, 60 and 0 hundredths of the ring empty.
		expect(
			await arc(page).evaluateAll((arcs) =>
				arcs.map((a) =>
					// Chrome computes the offset as `calc(60px)`.
					parseFloat(getComputedStyle(a).strokeDashoffset.replace('calc(', '')),
				),
			),
		).toEqual([100, 60, 0])
		// An empty ring draws no arc (its round caps would show a dot).
		expect(await css(arc(bars(page).nth(0)), 'opacity')).toBe('0')
		expect(await css(arc(bars(page).nth(1)), 'opacity')).toBe('1')
		// Inline: the label and value sit beside the ring, centered on it.
		const root = bars(page).nth(1)
		const b = await box(track(root))
		const label = await box(root.locator('[data-slot="progress-label"]'))
		expect(label.x).toBeGreaterThan(b.x + b.width)
		expect(label.y + label.height / 2).toBeCloseTo(b.y + b.height / 2, 0)
		done()
	})
})

test.describe('a value change', () => {
	for (const tempo of ['1', '5'] as const)
		test(`at ${tempo}× the fill and the arc spring to the value for the moderate spring and land on it`, async ({
			page,
		}) => {
			const done = await open(page, 'animated', { tempo })
			const spring = tokenMs('moderateSpringDuration', tempo)
			const travel = `${spring / 1000}s`
			for (const [button, share] of [
				['Advance', 40],
				['Back', 20],
			] as const) {
				const frame = await startTimes(page)
				await page.getByRole('button', { name: button }).click()
				for (const bar of await bars(page).all())
					await expect(bar).toHaveAttribute('aria-valuenow', String(share))
				await expect
					.poll(
						async () =>
							(
								await page.evaluate(
									() => (window as unknown as { __times: TimeEvent[] }).__times,
								)
							).filter((e) => e.type === 'transitionend').length,
					)
					.toBe(2)
				const times = await takeTimes(page)
				for (const [part, property] of [
					['fill', 'transform'],
					['arc', 'stroke-dashoffset'],
				] as const) {
					const start = times.find(
						(e) =>
							e.part === part &&
							e.type === 'transitionstart' &&
							e.property === property,
					)!
					const end = times.find(
						(e) =>
							e.part === part &&
							e.type === 'transitionend' &&
							e.property === property,
					)!
					expect(start, `${part} ${property} started`).toBeTruthy()
					expect(end, `${part} ${property} ended`).toBeTruthy()
					// The computed time is the token at this tempo, with no delay.
					expect(start.duration).toBe(travel)
					expect(start.delay).toBe('0s')
					// The measured time lasts it: within one frame under and three over.
					const measured = end.t - start.t
					expect(
						measured,
						`${part}: ${measured.toFixed(1)}ms`,
					).toBeGreaterThanOrEqual(spring - frame)
					expect(
						measured,
						`${part}: ${measured.toFixed(1)}ms`,
					).toBeLessThanOrEqual(spring + 3 * frame)
				}
				// It lands exactly on the value.
				expect(await page.evaluate(`(${fillShare})()`)).toBe(share)
				expect(await page.evaluate(`(${arcOffset})()`)).toBe(100 - share)
			}
			done()
		})

	test('at 5× the fill passes through the values between, never stepping back, and the arc with it', async ({
		page,
	}) => {
		const done = await open(page, 'animated', { tempo: '5' })
		await startFrames(page, fillShare)
		await page.getByRole('button', { name: 'Advance' }).click()
		await expect.poll(() => page.evaluate(`(${fillShare})()`)).toBe(40)
		const fills = (await stopFrames(page)).map((f) => f.v)
		const between = fills.filter((v) => v > 20 && v < 40)
		expect(between.length).toBeGreaterThanOrEqual(5)
		for (let i = 1; i < fills.length; i++)
			expect(fills[i]!).toBeGreaterThanOrEqual(fills[i - 1]!)
		await startFrames(page, arcOffset)
		await page.getByRole('button', { name: 'Finish' }).click()
		await expect.poll(() => page.evaluate(`(${arcOffset})()`)).toBe(0)
		const arcs = (await stopFrames(page)).map((f) => f.v)
		expect(arcs.filter((v) => v > 0 && v < 60).length).toBeGreaterThanOrEqual(5)
		await expect(bars(page).first()).toHaveAttribute('data-complete', '')
		done()
	})

	test('the first value is placed without motion', async ({ page }) => {
		await page.addInitScript(() => {
			const w = window as unknown as { __started: string[] }
			w.__started = []
			document.addEventListener(
				'transitionstart',
				(event) => {
					const target = event.target as Element
					if (target.matches?.('[data-slot="progress-indicator"]'))
						w.__started.push(event.propertyName)
				},
				true,
			)
		})
		const done = await open(page, 'animated', { tempo: '5' })
		await page.evaluate(
			() =>
				new Promise((resolve) =>
					requestAnimationFrame(() => requestAnimationFrame(resolve)),
				),
		)
		expect(await page.evaluate(`(${fillShare})()`)).toBe(20)
		expect(await page.evaluate(`(${arcOffset})()`)).toBe(80)
		expect(
			await page.evaluate(
				() => (window as unknown as { __started: string[] }).__started,
			),
		).toEqual([])
		done()
	})

	test('a value set from outside moves the standing fill', async ({ page }) => {
		const done = await open(page, 'outside-value')
		await expect(page.locator('[data-readout="progress"]')).toHaveText('20')
		await page.getByRole('button', { name: 'Set 80' }).click()
		await expect(page.locator('[data-readout="progress"]')).toHaveText('80')
		await expect(bars(page)).toHaveAttribute('aria-valuenow', '80')
		const t = await box(track(page))
		await expect
			.poll(async () => (await box(fill(page))).y - t.y)
			.toBeCloseTo(0.2 * t.height, 1)
		done()
	})
})

test.describe('every frame of a change', () => {
	// The ring's visible share, from the arc's dash offset (path length 100).
	const ringShare = () => {
		const arc = document.querySelector(
			'circle[data-slot="progress-indicator"]',
		)!
		const root = arc.closest('[role="progressbar"]')!
		const offset = getComputedStyle(arc).strokeDashoffset.replace('calc(', '')
		return root.hasAttribute('aria-valuenow')
			? Math.round((100 - Number.parseFloat(offset)) * 10) / 10
			: null
	}

	test('a value change moves the ring toward the value on every frame, never past it beyond the spring', async ({
		page,
	}) => {
		const done = await open(page, 'animated')
		const { before, frames, settled } = await sampleTransitionFrames(
			page,
			() => page.getByRole('button', { name: 'Advance' }).click(),
			ringShare,
		)
		expect(settled).toBe(true)
		expect(before).toBe(20)
		const shares = frames as number[]
		// It moves through the values between: a change, not a jump.
		expect(shares.filter((v) => v > 20 && v < 40).length).toBeGreaterThan(2)
		expectMonotonicToward(shares, 40, {
			overshoot: springOvershoot('moderate') * 20,
		})
		done()
	})

	test('from indeterminate, the ring lands on the value and never shows a full ring', async ({
		page,
	}) => {
		const done = await open(page, 'resolve')
		const { frames, settled } = await sampleTransitionFrames(
			page,
			() => page.getByRole('button', { name: 'Resolve' }).click(),
			ringShare,
		)
		expect(settled).toBe(true)
		const valued = frames.filter((v): v is number => v !== null)
		expect(valued.length).toBeGreaterThan(0)
		expectNeverPasses(valued, 100)
		expectMonotonicToward(valued, 60, { overshoot: 0 })
		done()
	})
})

test.describe('an unknown amount', () => {
	test('has no value, and a 40% pill sweeps the track for the loop token (FF 2s)', async ({
		page,
	}) => {
		const done = await open(page, 'indeterminate')
		const bar = bars(page)
		await expect(bar).not.toHaveAttribute('aria-valuenow')
		await expect(bar).toHaveAttribute('data-indeterminate', '')
		await expect(page.locator('[data-slot="progress-value"]')).toHaveText('')
		const t = await box(track(page))
		expect((await box(fill(page))).width).toBeCloseTo(0.4 * t.width, 1)
		expect(await css(fill(page), 'animation-iteration-count')).toBe('infinite')
		expect(durationsMs(await css(fill(page), 'animation-duration'))).toEqual([
			tokenMs('loopDuration', '1'),
		])
		expect(tokenMs('loopDuration', '1')).toBe(2000)
		// It travels from before the start to past the end.
		await startFrames(
			page,
			`() => { const f = document.querySelector('div[data-slot="progress-indicator"]').getBoundingClientRect(); return f.x }`,
		)
		await page.waitForTimeout(600)
		const xs = (await stopFrames(page)).map((f) => f.v)
		expect(new Set(xs).size).toBeGreaterThanOrEqual(10)
		expect(xs.at(-1)!).toBeGreaterThan(xs[0]!)
		done()
	})

	test('standing, the pill sweeps upward over 40% of the track', async ({
		page,
	}) => {
		const done = await open(page, 'vertical-indeterminate')
		const t = await box(track(page))
		expect((await box(fill(page))).height).toBeCloseTo(0.4 * t.height, 1)
		expect((await box(fill(page))).width).toBe(6)
		await startFrames(
			page,
			`() => document.querySelector('div[data-slot="progress-indicator"]').getBoundingClientRect().y`,
		)
		await page.waitForTimeout(600)
		const ys = (await stopFrames(page)).map((f) => f.v)
		expect(new Set(ys).size).toBeGreaterThanOrEqual(10)
		expect(ys.at(-1)!).toBeLessThan(ys[0]!)
		done()
	})

	test('right to left the pill sweeps leftward', async ({ page }) => {
		const done = await open(page, 'rtl')
		await startFrames(
			page,
			`() => document.querySelectorAll('div[data-slot="progress-indicator"]')[1].getBoundingClientRect().x`,
		)
		await page.waitForTimeout(600)
		const xs = (await stopFrames(page)).map((f) => f.v)
		expect(new Set(xs).size).toBeGreaterThanOrEqual(10)
		expect(xs.at(-1)!).toBeLessThan(xs[0]!)
		done()
	})

	for (const tempo of ['1', '5'] as const)
		test(`at ${tempo}× the ring travels and breathes for the loop tokens (FF 2s and 4s, slowed with the tempo)`, async ({
			page,
		}) => {
			const done = await open(page, 'circular-indeterminate', { tempo })
			await expect(bars(page)).toHaveAttribute('data-indeterminate', '')
			const scale = tempo === '5' ? 5 : 1
			expect(durationsMs(await css(arc(page), 'animation-duration'))).toEqual([
				tokenMs('loopDuration', tempo),
				tokenMs('loopBreathDuration', tempo),
			])
			expect([
				tokenMs('loopDuration', tempo),
				tokenMs('loopBreathDuration', tempo),
			]).toEqual([2000 * scale, 4000 * scale])
			expect(await css(arc(page), 'animation-timing-function')).toBe(
				'linear, ease-in-out',
			)
			// The dash breathes between 15 and 40 hundredths of the ring.
			await startFrames(
				page,
				`() => parseFloat(getComputedStyle(document.querySelector('circle[data-slot="progress-indicator"]')).strokeDasharray)`,
			)
			await page.waitForTimeout(400)
			const dashes = (await stopFrames(page)).map((f) => f.v)
			expect(new Set(dashes).size).toBeGreaterThanOrEqual(5)
			for (const dash of dashes) {
				expect(dash).toBeGreaterThanOrEqual(15)
				expect(dash).toBeLessThanOrEqual(40)
			}
			done()
		})

	test('a value ends the sweep and the fill takes it; taking it away sweeps again', async ({
		page,
	}) => {
		const done = await open(page, 'resolve')
		await expect(bars(page).first()).toHaveAttribute('data-indeterminate', '')
		expect(await css(fill(page).first(), 'animation-name')).not.toBe('none')
		await page.getByRole('button', { name: 'Resolve' }).click()
		for (const bar of await bars(page).all())
			await expect(bar).toHaveAttribute('aria-valuenow', '60')
		expect(await css(fill(page).first(), 'animation-name')).toBe('none')
		expect(await css(arc(page), 'animation-name')).toBe('none')
		await expect.poll(() => page.evaluate(`(${fillShare})()`)).toBe(60)
		await expect.poll(() => page.evaluate(`(${arcOffset})()`)).toBe(40)
		const t = await box(track(page).first())
		expect((await box(fill(page).first())).width).toBeCloseTo(t.width, 1)
		await page.getByRole('button', { name: 'Unknown' }).click()
		await expect(bars(page).first()).not.toHaveAttribute('aria-valuenow')
		expect(await css(fill(page).first(), 'animation-name')).not.toBe('none')
		expect((await box(fill(page).first())).width).toBeCloseTo(0.4 * t.width, 1)
		done()
	})

	// R26 (dispatcher, 2026-11-14): a value given to an indeterminate progress
	// lands on it directly, as the first value at mount does; only changes
	// between values spring. Sampled every frame from before the click to well
	// after it, at three points of the sweep.
	for (const phase of [0, 700, 1500])
		test(`a value given ${phase}ms into the sweep lands at once, bar and ring; the next value springs`, async ({
			page,
		}) => {
			const done = await open(page, 'resolve')
			await page.evaluate(
				(ms) => new Promise((resolve) => setTimeout(resolve, ms)),
				phase,
			)
			await page.evaluate(() => {
				const w = window as unknown as { __land: Landing[]; __landing: boolean }
				w.__land = []
				w.__landing = true
				const tick = () => {
					if (!w.__landing) return
					const root = document.querySelector('[role="progressbar"]')!
					const fill = root.querySelector(
						'div[data-slot="progress-indicator"]',
					)!
					const track = fill.parentElement!.getBoundingClientRect()
					const f = fill.getBoundingClientRect()
					const arc = document.querySelector(
						'circle[data-slot="progress-indicator"]',
					)!
					const style = getComputedStyle(arc)
					w.__land.push({
						now: root.getAttribute('aria-valuenow'),
						fill:
							Math.round(((f.right - track.left) / track.width) * 1000) / 10,
						arc: parseFloat(style.strokeDashoffset.replace('calc(', '')),
						dash: style.strokeDasharray,
					})
					requestAnimationFrame(tick)
				}
				requestAnimationFrame(tick)
			})
			await page.getByRole('button', { name: 'Resolve' }).click()
			for (const bar of await bars(page).all())
				await expect(bar).toHaveAttribute('aria-valuenow', '60')
			await page.waitForTimeout(400)
			const frames = await page.evaluate(() => {
				const w = window as unknown as { __land: Landing[]; __landing: boolean }
				w.__landing = false
				return w.__land
			})
			const before = frames.filter((frame) => frame.now === null)
			const after = frames.filter((frame) => frame.now === '60')
			expect(before.length).toBeGreaterThan(0)
			expect(after.length).toBeGreaterThan(10)
			// Every frame with the value: the fill and the arc already on it, never
			// a full ring or a fill past the value.
			for (const frame of after)
				expect(frame, JSON.stringify(frame)).toEqual({
					now: '60',
					fill: 60,
					arc: 40,
					dash: '100px, 100px',
				})
			// The next value springs, the fill and the arc through the values
			// between.
			const frame = await startTimes(page)
			expect(frame).toBeGreaterThan(0)
			await startFrames(page, fillShare)
			await page.getByRole('button', { name: 'Advance' }).click()
			await expect.poll(() => page.evaluate(`(${fillShare})()`)).toBe(90)
			const fills = (await stopFrames(page)).map((f) => f.v)
			expect(fills.filter((v) => v > 60 && v < 90).length).toBeGreaterThan(2)
			await expect
				.poll(async () =>
					(
						await page.evaluate(
							() => (window as unknown as { __times: TimeEvent[] }).__times,
						)
					)
						.filter((e) => e.type === 'transitionstart')
						.map((e) => `${e.part} ${e.property}`)
						.sort(),
				)
				.toEqual(['arc stroke-dashoffset', 'fill transform'])
			done()
		})
})

// R22: the old value text was a polite live region. The root is now the
// `progressbar` (its value read on demand, its children presentational), so
// the announcement is a visually hidden status node beside it.
const statuses = (page: Page) => page.locator('[data-slot="progress-status"]')
const statusOf = (root: Locator) =>
	root.locator('xpath=following-sibling::*[1][@data-slot="progress-status"]')

test.describe('the announcement', () => {
	test('a static progress has a polite, visually hidden live node outside the progressbar that says nothing on mount', async ({
		page,
	}) => {
		const done = await open(page, 'animated')
		await page.evaluate(
			() =>
				new Promise((resolve) =>
					requestAnimationFrame(() => requestAnimationFrame(resolve)),
				),
		)
		const roots = await bars(page).all()
		expect(roots.length).toBe(2)
		await expect(statuses(page)).toHaveCount(2)
		for (const root of roots) {
			const status = statusOf(root)
			await expect(status).toHaveAttribute('aria-live', 'polite')
			await expect(status).toHaveAttribute('aria-atomic', 'true')
			await expect(status).toHaveText('')
			// Not one of the progressbar's presentational descendants.
			expect(
				await status.evaluate((node) => node.closest('[role="progressbar"]')),
			).toBeNull()
			// Read, not seen: a 1px clipped box out of the flow.
			expect(await css(status, 'position')).toBe('absolute')
			expect(await css(status, 'clip')).toBe('rect(0px, 0px, 0px, 0px)')
			const b = await box(status)
			expect(b.width).toBeLessThanOrEqual(1)
			expect(b.height).toBeLessThanOrEqual(1)
		}
		done()
	})

	test('each value change is announced with the value the progressbar reads, completion included', async ({
		page,
	}) => {
		const done = await open(page, 'animated')
		const bar = page.getByTestId('syncing-bar')
		const ringRoot = page.getByTestId('syncing-ring')
		for (const [button, text] of [
			['Advance', '40%'],
			['Advance', '60%'],
			['Back', '40%'],
			['Finish', '100%'],
		] as const) {
			await page.getByRole('button', { name: button }).click()
			for (const root of [bar, ringRoot]) {
				await expect(statusOf(root)).toHaveText(text)
				await expect(root).toHaveAttribute('aria-valuetext', text)
			}
		}
		done()
	})

	test('an unknown amount clears it and a value is announced; without a ProgressValue or with aria-live="off" nothing is', async ({
		page,
	}) => {
		const done = await open(page, 'resolve')
		const preparing = page.getByRole('progressbar', { name: 'Preparing' })
		const quiet = page.getByRole('progressbar', { name: 'Quiet' })
		const silenced = page.getByRole('progressbar', { name: 'Silenced' })
		await expect(statuses(page)).toHaveCount(4)
		await expect(statuses(page)).toHaveText(['', '', '', ''])
		await page.getByRole('button', { name: 'Resolve' }).click()
		for (const root of await preparing.all())
			await expect(statusOf(root)).toHaveText('60%')
		await page.getByRole('button', { name: 'Advance' }).click()
		for (const root of await preparing.all())
			await expect(statusOf(root)).toHaveText('90%')
		await page.getByRole('button', { name: 'Unknown' }).click()
		for (const root of await preparing.all())
			await expect(statusOf(root)).toHaveText('')
		await page.getByRole('button', { name: 'Resolve' }).click()
		for (const root of await preparing.all())
			await expect(statusOf(root)).toHaveText('60%')
		// Neither the bar without a value nor the opted-out one ever spoke.
		await expect(quiet).toHaveAttribute('aria-valuetext', '60%')
		await expect(statusOf(quiet)).toHaveText('')
		await expect(silenced).toHaveAttribute('aria-valuetext', '60%')
		await expect(statusOf(silenced)).toHaveText('')
		done()
	})
})

test.describe('with reduced motion', () => {
	test.beforeEach(async ({ page }) => {
		await page.emulateMedia({ reducedMotion: 'reduce' })
	})

	test('a value change lands at once', async ({ page }) => {
		const done = await open(page, 'animated', { tempo: '5' })
		expect(await css(fill(page), 'transition-property')).toBe('none')
		expect(await css(arc(page), 'transition-property')).toBe('none')
		await page.getByRole('button', { name: 'Advance' }).click()
		await page.evaluate(
			() =>
				new Promise((resolve) =>
					requestAnimationFrame(() => requestAnimationFrame(resolve)),
				),
		)
		expect(await page.evaluate(`(${fillShare})()`)).toBe(40)
		expect(await page.evaluate(`(${arcOffset})()`)).toBe(60)
		done()
	})

	test('an unknown amount rests in the middle of the track and pulses; the ring pulses in place', async ({
		page,
	}) => {
		const done = await open(page, 'indeterminate')
		const t = await box(track(page))
		await startFrames(
			page,
			`() => { const f = document.querySelector('div[data-slot="progress-indicator"]'); return f.getBoundingClientRect().x * 1000 + Math.round(parseFloat(getComputedStyle(f).opacity) * 100) }`,
		)
		await page.waitForTimeout(600)
		const frames = (await stopFrames(page)).map((f) => f.v)
		// Never moves: the same left edge (30% in), while the opacity changes.
		const xs = new Set(frames.map((v) => Math.round(v / 1000)))
		expect(xs.size).toBe(1)
		expect([...xs][0]).toBe(Math.round(t.x + 0.3 * t.width))
		expect(new Set(frames.map((v) => v % 1000)).size).toBeGreaterThan(1)
		await openStory(page, story('circular-indeterminate'))
		expect(await css(arc(page), 'rotate')).toBe('none')
		expect(await css(arc(page), 'animation-iteration-count')).toBe('infinite')
		expect(durationsMs(await css(arc(page), 'animation-duration'))).toEqual([
			(tokenMs('slowDuration', '1') * 25) / 3,
		])
		done()
	})
})

test.describe('in forced colors', () => {
	test.use({ forcedColors: 'active' })

	test('the track is outlined and the fill and the arc are the highlight', async ({
		page,
	}) => {
		const done = await open(page, 'animated')
		expect(
			await page.evaluate(() => matchMedia('(forced-colors: active)').matches),
		).toBe(true)
		const system = await page.evaluate(() => {
			const probe = document.createElement('div')
			document.body.append(probe)
			probe.style.color = 'Highlight'
			const highlight = getComputedStyle(probe).color
			probe.style.color = 'CanvasText'
			const text = getComputedStyle(probe).color
			probe.style.color = 'Canvas'
			const canvas = getComputedStyle(probe).color
			probe.remove()
			return { highlight, text, canvas }
		})
		const bar = track(bars(page).first())
		expect(await css(bar, 'outline-style')).toBe('solid')
		expect(await css(bar, 'outline-color')).toBe(system.text)
		expect(await css(bar, 'background-color')).toBe(system.canvas)
		expect(await css(fill(page), 'background-color')).toBe(system.highlight)
		expect(await css(arc(page), 'stroke')).toBe(system.highlight)
		expect(await css(ring(page), 'stroke')).not.toBe(system.highlight)
		done()
	})
})

test.describe('options and layering', () => {
	test('min / max, a unit format, a function format and getValueLabel', async ({
		page,
	}) => {
		const done = await open(page, 'formats')
		const setup = page.getByRole('progressbar', {
			name: 'Account setup, step 3 of 5',
		})
		await expect(setup).toHaveAttribute('aria-valuetext', '50%')
		await expect(setup.locator('[data-slot="progress-value"]')).toHaveText(
			'50%',
		)
		expect((await box(fill(setup))).x).toBeCloseTo(
			(await box(track(setup))).x - 0.5 * (await box(track(setup))).width,
			1,
		)
		const download = page.getByRole('progressbar', { name: 'Download' })
		await expect(download.locator('[data-slot="progress-value"]')).toHaveText(
			/120/,
		)
		const backup = page.getByRole('progressbar', { name: 'Backup' })
		await expect(backup.locator('[data-slot="progress-value"]')).toHaveText(
			'15 min left',
		)
		const copying = page.getByRole('progressbar', { name: 'Copying files' })
		await expect(copying).toHaveAttribute(
			'aria-valuetext',
			'3 of 12 files, 25%',
		)
		done()
	})

	test('native attributes, a class function, style and render land on the root; parts take theirs', async ({
		page,
	}) => {
		const done = await open(page, 'native-props')
		const root = page.getByRole('progressbar', { name: 'Native upload' })
		await expect(root).toHaveJSProperty('tagName', 'SECTION')
		await expect(root).toHaveAttribute('id', 'native-progress')
		await expect(root).toHaveAttribute('title', 'Upload')
		await expect(root).toHaveClass(/app-progress app-progressing/)
		// Glaze's look and the app's style together.
		expect(await css(root, 'display')).toBe('flex')
		expect(await css(root, 'margin-inline-start')).toBe('4px')
		await expect(page.getByTestId('native-track')).toHaveAttribute(
			'data-slot',
			'progress-track',
		)
		await expect(page.getByTestId('native-indicator')).toHaveAttribute(
			'data-slot',
			'progress-indicator',
		)
		// `color` takes the accent: the danger fill differs from the ink one.
		const danger = page.getByRole('progressbar', { name: 'Danger upload' })
		expect(await css(fill(danger), 'background-color')).not.toBe(
			await css(fill(root), 'background-color'),
		)
		done()
	})

	test('an unmounted progress leaves nothing behind', async ({ page }) => {
		const done = await open(page, 'animated')
		await skipOnDevServer(page)
		await page.getByRole('button', { name: 'Advance' }).click()
		await switchStory(page, 'fluid-button--variants')
		await page.waitForFunction(
			() => !document.querySelector('[data-slot="progress"]'),
		)
		await switchStory(page, story('resolve'))
		await page.waitForFunction(
			() => !!document.querySelector('[data-slot="progress"]'),
		)
		await page.getByRole('button', { name: 'Resolve' }).click()
		await switchStory(page, 'fluid-button--variants')
		await page.waitForFunction(
			() => !document.querySelector('[data-slot="progress"]'),
		)
		await expect
			.poll(() => detachedElements(page, '[data-slot^="progress"]'))
			.toBe(0)
		done()
	})

	test('the leak check sees a progress something still holds', async ({
		page,
	}) => {
		await openStory(page, story('animated'))
		await skipOnDevServer(page)
		await page.evaluate(() => {
			;(globalThis as { held?: Element | null }).held = document.querySelector(
				'[data-slot="progress"]',
			)
		})
		await switchStory(page, 'fluid-button--variants')
		await page.waitForFunction(
			() => !document.querySelector('[data-slot="progress"]'),
		)
		// One held node keeps its whole detached tree: both roots (bar and ring).
		expect(await detachedElements(page, '[data-slot="progress"]')).toBe(2)
	})
})

test.describe('composed from the layers', () => {
	test('the same progressbar names, values, shown value and fill as the pre-bound progress', async ({
		page,
	}) => {
		const done = await open(page, 'composed-from-the-layers')
		const share = (bar: Locator) =>
			bar.locator('[data-slot="progress-indicator"]').evaluate((fill) => {
				const track = fill.parentElement!.getBoundingClientRect()
				const box = fill.getBoundingClientRect()
				return Math.round(((box.right - track.left) / track.width) * 100)
			})
		const names = [
			'Composed upload',
			'Pre-bound upload',
			'Composed sync',
			'Pre-bound sync',
		]
		for (const value of ['40', '80']) {
			for (const name of names) {
				const bar = page.getByRole('progressbar', { name, exact: true })
				await expect(bar).toHaveAttribute('aria-valuenow', value)
				await expect(bar.locator('[data-slot="progress-value"]')).toHaveText(
					`${value}%`,
				)
				if (name.endsWith('upload'))
					await expect.poll(() => share(bar)).toBe(Number(value))
				else await expect(bar.locator('svg circle')).toHaveCount(2)
			}
			await page.getByRole('button', { name: 'Advance' }).click()
		}
		done()
	})
})

test('progress mounts under reactive Show and Match without owner diagnostics', async ({
	page,
}) => {
	const done = await open(page, 'conditional')
	for (const action of ['Pause', 'Resume', 'Pause', 'Resume']) {
		await page.getByRole('button', { name: action }).click()
		await expect(
			page.getByRole('progressbar', {
				name: action === 'Pause' ? 'Paused' : 'Uploading',
			}),
		).toHaveAttribute('aria-valuenow', '0.5')
	}
	done()
})
