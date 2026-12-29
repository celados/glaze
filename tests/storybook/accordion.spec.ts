import type { Locator, Page } from '@playwright/test'

import { expect, test } from '@playwright/test'
import { readFileSync } from 'node:fs'

import { holdAnimations, stepAnimation } from '../animation-clock'
import { collectFindings, type Finding } from '../diagnostics/sweep'
import { detachedElements, skipOnDevServer } from './leaks'
import { collectErrors, openStory, switchStory } from './story'

// Accordion on UI SDK (docs/ui-sdk-migration/components/accordion.md): the look,
// the panel's motion and Glaze's layering. Keyboard, focus and ARIA are the
// conformance contract (tests/conformance/accordion.contract.ts). Everything
// reads what a user or assistive technology observes (role, ARIA, focus,
// computed style, geometry) or what the DOM contract lists (data-slot,
// data-open, data-ending-style).

const story = (name: string) => `fluid-accordion--${name}`

type Globals = Record<string, string>

/** Opens a story, failing the test on page errors and Solid dev diagnostics. */
async function open(page: Page, name: string, globals: Globals = {}) {
	const errors = collectErrors(page)
	const findings: Finding[] = []
	collectFindings(page, () => name, findings)
	await openStory(page, story(name), globals)
	// Geometry (widths, heights, positions) is read with the label font loaded.
	await page.evaluate(async () => {
		await document.fonts.ready
	})
	return () => {
		expect(errors).toEqual([])
		expect(findings).toEqual([])
	}
}

const trigger = (scope: Page | Locator, name: string) =>
	scope.getByRole('button', { name, exact: true })
const region = (scope: Page | Locator, name: string) =>
	scope.getByRole('region', { name, exact: true })
/** The item whose trigger has this name. */
const item = (page: Page, name: string) =>
	page
		.locator('[data-slot="accordion-item"]')
		.filter({ has: trigger(page, name) })

const css = (target: Locator, property: string, pseudo?: string) =>
	target.evaluate(
		(node, [name, element]) =>
			getComputedStyle(node, element ?? null).getPropertyValue(name!),
		[property, pseudo] as const,
	)
/** The visible label of a trigger (not its aria-hidden semibold copy). */
const label = (button: Locator) =>
	button.locator('span:not([aria-hidden]) > span:not([aria-hidden])')
/** The chevron box of a trigger. */
const chevron = (button: Locator) => button.locator('> span[aria-hidden]')

type Tempo = '1' | '5'

/**
 * A duration of the generated `motion` group at a Storybook tempo, in ms: at 1×
 * as scripts/generate-motion-tokens.mjs wrote it into
 * src/styles/tokens.stylex.ts, at 5× as it wrote the review theme
 * .storybook/motion-tempo.stylex.ts (`bun run lint` fails when either is stale
 * against fluidSpring). A CSS time is read in ms, an exit tween's seconds are
 * converted.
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
	type: 'transitionstart' | 'transitionend' | 'removed'
	part: 'panel' | 'chevron'
	property: string
	t: number
	duration: string
}

/**
 * Logs, with `performance.now()`, every transition the first item's panel and
 * chevron start and end, the panel's computed `transition-duration` at that
 * moment, and the panel's removal from the document; returns the page's frame
 * interval (median of 20 frames). Measurements are from the events and the
 * removal, not from sampled poses, so a wrong duration shows at any tempo.
 */
async function startTimes(page: Page) {
	return page.evaluate(async () => {
		const w = window as unknown as { __times: TimeEvent[] }
		w.__times = []
		const first = () =>
			document.querySelector('[data-slot="accordion-item"]') ?? undefined
		const partOf = (node: EventTarget | null) => {
			const element = node as Element | null
			if (!element || !first()?.contains(element)) return undefined
			if (element.matches('[data-slot="accordion-panel"]')) return 'panel'
			if (
				element.matches('[data-slot="accordion-trigger"] > span[aria-hidden]')
			)
				return 'chevron'
			return undefined
		}
		for (const type of ['transitionstart', 'transitionend'] as const)
			document.addEventListener(
				type,
				(event) => {
					const part = partOf(event.target)
					if (!part) return
					w.__times.push({
						type,
						part,
						property: event.propertyName,
						// A start is the transition's own start time on the document
						// timeline (the same origin as performance.now()), not
						// the event's dispatch, which a busy frame delays.
						t:
							type === 'transitionstart'
								? Number(
										(event.target as Element)
											.getAnimations()
											.find(
												(animation) =>
													(animation as CSSTransition).transitionProperty ===
													event.propertyName,
											)?.startTime ?? performance.now(),
									)
								: performance.now(),
						duration: getComputedStyle(event.target as Element)
							.transitionDuration,
					})
				},
				true,
			)
		new MutationObserver((records) => {
			for (const record of records)
				for (const node of record.removedNodes)
					if (
						node instanceof Element &&
						node.matches('[data-slot="accordion-panel"]')
					)
						w.__times.push({
							type: 'removed',
							part: 'panel',
							property: '',
							t: performance.now(),
							duration: '',
						})
		}).observe(first()!, { childList: true, subtree: true })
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
	})
}
const takeTimes = (page: Page) =>
	page.evaluate(() => {
		const w = window as unknown as { __times: TimeEvent[] }
		const times = w.__times
		w.__times = []
		return times
	})

type TimeMark = {
	type: TimeEvent['type']
	part: TimeEvent['part']
	property?: string
}

/**
 * The time from the last `from` event to the first `to` event after it. The
 * last start: a panel inserted on its starting style may start and end a
 * transition within its first frame before the one UI SDK starts.
 */
function span(times: TimeEvent[], from: TimeMark, to: TimeMark) {
	const is = (want: TimeMark) => (e: TimeEvent) =>
		e.type === want.type &&
		e.part === want.part &&
		(want.property === undefined || e.property === want.property)
	const start = times.findLastIndex(is(from))
	const end = times.findIndex((e, i) => i > start && is(to)(e))
	expect(
		start,
		`${from.type} ${from.part} ${from.property ?? ''}`,
	).toBeGreaterThanOrEqual(0)
	expect(end, `${to.type} ${to.part} ${to.property ?? ''}`).toBeGreaterThan(
		start,
	)
	return times[end]!.t - times[start]!.t
}

/**
 * A measured time lasts its token: from the motion's own start time to the
 * event that marks its end, within one frame either side of the token (the
 * start and end are each seen on a frame) and up to three frames over it (the
 * end event's frame and scheduling).
 */
function lasts(measured: number, token: number, frame: number, what: string) {
	expect(measured, `${what}: ${measured.toFixed(1)}ms`).toBeGreaterThanOrEqual(
		token - frame,
	)
	expect(measured, `${what}: ${measured.toFixed(1)}ms`).toBeLessThanOrEqual(
		token + 3 * frame,
	)
}

type PanelFrame = {
	t: number
	present: boolean
	height: number
	opacity: number
	ending: boolean
	after: number
}

/**
 * Samples the first panel of the story (and the line below the accordion) every
 * animation frame until `stop`. Reads re-query by selector: no handle keeps a
 * removed panel alive, and a removed panel reads as absent.
 */
async function startPanelFrames(page: Page, index = 0) {
	await page.evaluate((index) => {
		const w = window as unknown as {
			__panel: { frames: PanelFrame[]; run: number }
		}
		const run = (w.__panel?.run ?? 0) + 1
		w.__panel = { frames: [], run }
		const tick = () => {
			if (w.__panel.run !== run) return
			const items = document.querySelectorAll('[data-slot="accordion-item"]')
			const panel = items[index]?.querySelector<HTMLElement>(
				'[data-slot="accordion-panel"]',
			)
			const shown = !!panel && !panel.hidden
			const after = document.querySelector('[data-testid="after"]')
			w.__panel.frames.push({
				t: performance.now(),
				present: shown,
				height: shown ? panel!.getBoundingClientRect().height : 0,
				opacity: shown ? Number(getComputedStyle(panel!).opacity) : 0,
				ending: !!panel?.hasAttribute('data-ending-style'),
				after: after?.getBoundingClientRect().y ?? 0,
			})
			requestAnimationFrame(tick)
		}
		requestAnimationFrame(tick)
	}, index)
}
async function stopPanelFrames(page: Page) {
	return page.evaluate(() => {
		const w = window as unknown as {
			__panel: { frames: PanelFrame[]; run: number }
		}
		w.__panel.run++
		return w.__panel.frames
	})
}
/** Waits until the first panel is gone, or settled open with no transition. */
const panelGone = (page: Page, index = 0) =>
	page.waitForFunction(
		(index) =>
			!document
				.querySelectorAll('[data-slot="accordion-item"]')
				[index]?.querySelector('[data-slot="accordion-panel"]'),
		index,
	)
const panelSettled = (page: Page, index = 0) =>
	page.waitForFunction((index) => {
		const panel = document
			.querySelectorAll('[data-slot="accordion-item"]')
			[index]?.querySelector<HTMLElement>('[data-slot="accordion-panel"]')
		return (
			!!panel &&
			panel.getAnimations().length === 0 &&
			panel.style.getPropertyValue('--accordion-panel-height') === 'auto'
		)
	}, index)
/** Waits until the first panel is mid-flight (height strictly inside the range). */
const panelBetween = (page: Page, low: number, high: number, ending: boolean) =>
	page.waitForFunction(
		([low, high, ending]) => {
			const panel = document.querySelector<HTMLElement>(
				'[data-slot="accordion-panel"]',
			)
			if (!panel || panel.hasAttribute('data-ending-style') !== ending)
				return false
			const height = panel.getBoundingClientRect().height
			return height > low && height < high
		},
		[low, high, ending] as const,
		{ polling: 'raf' },
	)
/** The largest change of height between two painted frames. */
const largestStep = (frames: PanelFrame[]) =>
	Math.max(
		...frames
			.slice(1)
			.map((frame, i) =>
				frame.present && frames[i]!.present
					? Math.abs(frame.height - frames[i]!.height)
					: 0,
			),
	)

/**
 * Switches the open page onto `target` and samples, every frame from the one
 * the open item's glyph first exists in, the angle a user sees: the chevron
 * box's `rotate` plus the glyph's own. Also logs the glyph's animation events
 * with `performance.now()`.
 */
async function sampleMountTurn(page: Page, target: string, name: string) {
	await page.evaluate(
		([target, name]) => {
			const w = window as unknown as {
				__mount: { angle: number; closed: number[]; t: number }[]
				__glyph: { type: string; t: number; duration: string }[]
			}
			w.__mount = []
			w.__glyph = []
			const degrees = (element: Element) => {
				const rotate = getComputedStyle(element).rotate
				return rotate === 'none' ? 0 : Number.parseFloat(rotate)
			}
			for (const type of ['animationstart', 'animationend'])
				document.addEventListener(
					type,
					(event) => {
						const svg = event.target as Element
						if (
							svg
								.closest?.('[data-slot="accordion-trigger"]')
								?.textContent?.includes(name!)
						)
							w.__glyph.push({
								type,
								// The start: the animation's own start time on the
								// document timeline (same origin as performance.now()),
								// not the event's dispatch, which a busy mount frame
								// delays.
								t:
									type === 'animationstart'
										? Number(
												svg.getAnimations()[0]?.startTime ?? performance.now(),
											)
										: performance.now(),
								duration: getComputedStyle(svg).animationDuration,
							})
					},
					true,
				)
			const tick = () => {
				const triggers = [
					...document.querySelectorAll('[data-slot="accordion-trigger"]'),
				]
				const open = triggers.find((t) => t.textContent?.includes(name!))
				const svg = open?.querySelector('svg')
				if (svg)
					w.__mount.push({
						angle: degrees(svg) + degrees(svg.parentElement!),
						closed: triggers
							.filter((t) => t !== open && !t.hasAttribute('data-disabled'))
							.map((t) => {
								const glyph = t.querySelector('svg')!
								return degrees(glyph) + degrees(glyph.parentElement!)
							}),
						t: performance.now(),
					})
				if (w.__mount.length < 40) requestAnimationFrame(tick)
			}
			requestAnimationFrame(tick)
			;(
				window as unknown as {
					__STORYBOOK_PREVIEW__: {
						channel: { emit: (...args: unknown[]) => void }
					}
				}
			).__STORYBOOK_PREVIEW__.channel.emit('setCurrentStory', {
				storyId: target,
				viewMode: 'story',
			})
		},
		[target, name] as const,
	)
	await page.waitForFunction(
		() => (window as unknown as { __mount: unknown[] }).__mount.length >= 40,
	)
	return page.evaluate(() => {
		const w = window as unknown as {
			__mount: { angle: number; closed: number[]; t: number }[]
			__glyph: { type: string; t: number; duration: string }[]
		}
		return { frames: w.__mount, glyph: w.__glyph }
	})
}

test.describe('Accordion', () => {
	test('FF look: muted rows on the row padding; the open row is lit and semibold, its chevron turned, its item tinted', async ({
		page,
	}) => {
		const done = await open(page, 'fixture')
		const how = trigger(page, 'How does it open?')
		const what = trigger(page, 'What is fluid hover?')
		await page.mouse.move(0, 0)
		await expect(how).toHaveAttribute('aria-expanded', 'true')
		// The row: 8px block padding around the label (size.accordionPy).
		expect(await css(what, 'padding-top')).toBe('8px')
		expect(await css(what, 'padding-bottom')).toBe('8px')
		expect(await css(label(what), 'font-variation-settings')).not.toBe(
			await css(label(how), 'font-variation-settings'),
		)
		// Semibold: the weight of the invisible copy that reserves the width.
		expect(await css(label(how), 'font-variation-settings')).toBe(
			await css(
				how.locator('span[aria-hidden]').first(),
				'font-variation-settings',
			),
		)
		expect(await css(label(what), 'color')).not.toBe(
			await css(label(how), 'color'),
		)
		// The chevron turns 90° toward the panel.
		expect(await css(chevron(how), 'rotate')).toBe('90deg')
		expect(await css(chevron(what), 'rotate')).toBe('0deg')
		// The glyph: stroke 2 and foreground when lit, 1.5 and muted at rest.
		expect(await css(chevron(how).locator('svg'), 'stroke-width')).toBe('2px')
		expect(await css(chevron(what).locator('svg'), 'stroke-width')).toBe(
			'1.5px',
		)
		// `highlight="item"`: the open item holds a tint that spans row and panel.
		await expect
			.poll(() => css(item(page, 'How does it open?'), 'opacity', '::before'))
			.toBe('1')
		expect(
			await css(item(page, 'What is fluid hover?'), 'opacity', '::before'),
		).toBe('0')
		const tinted = (await item(page, 'How does it open?').boundingBox())!
		const row = (await how.boundingBox())!
		const answer = (await region(page, 'How does it open?').boundingBox())!
		expect(tinted.height).toBeCloseTo(row.height + answer.height, 0)
		// The panel's content box carries the padding: 4px above, 12px below.
		const inner = region(page, 'How does it open?').locator('> div')
		expect(await css(inner, 'padding-top')).toBe('4px')
		expect(await css(inner, 'padding-bottom')).toBe('12px')
		done()
	})

	test("an opening row does not change the accordion's width: the semibold copy reserves it", async ({
		page,
	}) => {
		const done = await open(page, 'fixture')
		const what = trigger(page, 'What is fluid hover?')
		// The label's own max-content width, as a shrink-wrapping container
		// would size the accordion.
		const intrinsic = () =>
			what
				.locator('> span')
				.first()
				.evaluate((cell: HTMLElement) => {
					const { width, flex } = cell.style
					cell.style.width = 'max-content'
					cell.style.flex = 'none'
					const measured = cell.getBoundingClientRect().width
					cell.style.width = width
					cell.style.flex = flex
					return measured
				})
		const before = await intrinsic()
		await what.click()
		await expect(what).toHaveAttribute('aria-expanded', 'true')
		await expect
			.poll(() => css(label(what), 'font-variation-settings'))
			.toBe(
				await css(
					what.locator('span[aria-hidden]').first(),
					'font-variation-settings',
				),
			)
		expect(Math.abs((await intrinsic()) - before)).toBeLessThanOrEqual(0.5)
		done()
	})

	test('highlight defaults to the item: an accordion without it tints its open item', async ({
		page,
	}) => {
		const done = await open(page, 'single-expand')
		await expect
			.poll(() => css(item(page, 'Getting Started'), 'opacity', '::before'))
			.toBe('1')
		expect(
			await css(trigger(page, 'Getting Started'), 'content', '::before'),
		).toBe('none')
		done()
	})

	test('hover fills the row and lights its label; a disabled row never fills', async ({
		page,
	}) => {
		const done = await open(page, 'fixture')
		const what = trigger(page, 'What is fluid hover?')
		await page.mouse.move(0, 0)
		const resting = await css(label(what), 'color')
		expect(await css(what, 'opacity', '::after')).toBe('0')
		await what.hover()
		await expect.poll(() => css(what, 'opacity', '::after')).toBe('1')
		await expect.poll(() => css(label(what), 'color')).not.toBe(resting)
		const locked = trigger(page, 'Locked item')
		await locked.hover({ force: true })
		await expect.poll(() => css(what, 'opacity', '::after')).toBe('0')
		expect(await css(locked, 'opacity', '::after')).toBe('0')
		expect(await css(locked, 'opacity')).toBe('0.5')
		done()
	})

	test('highlight="trigger": the open row tints only while hovered; no item tint', async ({
		page,
	}) => {
		const done = await open(page, 'fixture-trigger')
		const how = trigger(page, 'How does it open?')
		await page.mouse.move(0, 0)
		expect(
			await css(item(page, 'How does it open?'), 'content', '::before'),
		).toBe('none')
		expect(await css(how, 'opacity', '::before')).toBe('0')
		await how.hover()
		await expect.poll(() => css(how, 'opacity', '::before')).toBe('1')
		// A closed row shows the hover fill, not the open tint.
		const what = trigger(page, 'What is fluid hover?')
		await what.hover()
		await expect.poll(() => css(how, 'opacity', '::before')).toBe('0')
		expect(await css(what, 'opacity', '::before')).toBe('0')
		await expect.poll(() => css(what, 'opacity', '::after')).toBe('1')
		done()
	})

	test('keyboard focus rings the row; a click does not', async ({ page }) => {
		const done = await open(page, 'fixture')
		const what = trigger(page, 'What is fluid hover?')
		await what.click()
		expect(await css(what, 'outline-width')).toBe('0px')
		await page.keyboard.press('Shift+Tab')
		await page.keyboard.press('Tab')
		await expect(what).toBeFocused()
		expect(await css(what, 'outline-width')).toBe('1px')
		expect(await css(what, 'outline-style')).toBe('solid')
		done()
	})

	test('the panel opens from 0 to its full height without stepping back, and the rows below move with it', async ({
		page,
	}) => {
		const done = await open(page, 'motion', { tempo: '5' })
		const button = trigger(page, 'How does the panel move?')
		const below = (await page.getByTestId('after').boundingBox())!.y
		await startPanelFrames(page)
		await button.click()
		await panelSettled(page)
		const frames = (await stopPanelFrames(page)).filter((f) => f.present)
		const full = frames.at(-1)!.height
		expect(full).toBeGreaterThan(100)
		// It starts closed, grows without stepping back, and paints many frames
		// in between.
		expect(frames[0]!.height).toBeLessThanOrEqual(0.5)
		const moving = frames.filter((f) => f.height > 1 && f.height < full - 1)
		expect(moving.length).toBeGreaterThanOrEqual(8)
		for (const [i, frame] of frames.entries())
			if (i > 0)
				expect(frame.height).toBeGreaterThanOrEqual(frames[i - 1]!.height - 1)
		// The text fades in with it (FF: 60ms against the spring): fully shown
		// no later than the height reaches its end.
		const shown = frames.findIndex((f) => f.opacity > 0.99)
		const reached = frames.findIndex((f) => f.height >= full - 0.5)
		expect(shown).toBeGreaterThan(0)
		expect(shown).toBeLessThanOrEqual(reached)
		// The line below travels with the panel.
		const travelled = frames.filter(
			(f) => f.after > below + 1 && f.after < below + full - 1,
		)
		expect(travelled.length).toBeGreaterThanOrEqual(4)
		done()
	})

	test('the panel closes without stepping back and paints its closed pose before UI SDK removes it', async ({
		page,
	}) => {
		const done = await open(page, 'motion', { tempo: '5' })
		const button = trigger(page, 'How does the panel move?')
		await button.click()
		await panelSettled(page)
		await startPanelFrames(page)
		await button.click()
		await panelGone(page)
		const frames = await stopPanelFrames(page)
		const shown = frames.filter((f) => f.present)
		const full = shown[0]!.height
		const exiting = shown.filter((f) => f.ending)
		expect(exiting.length).toBeGreaterThanOrEqual(8)
		// Only falls, mid-way painted, and the last painted frame is closed: the
		// panel is removed after its exit, never cut.
		for (const [i, frame] of exiting.entries())
			if (i > 0)
				expect(frame.height).toBeLessThanOrEqual(exiting[i - 1]!.height + 0.5)
		expect(
			exiting.some((f) => f.height > full * 0.3 && f.height < full * 0.7),
		).toBe(true)
		expect(shown.at(-1)!.height).toBeLessThanOrEqual(1)
		expect(shown.at(-1)!.opacity).toBe(0)
		// The fade ends before the height does.
		const faded = exiting.find((f) => f.opacity === 0)!
		expect(faded.height).toBeGreaterThan(10)
		await expect(region(page, 'How does the panel move?')).toHaveCount(0)
		done()
	})

	test('closed mid-open, the panel shrinks from where it is; opened mid-close, it grows from where it is', async ({
		page,
	}) => {
		const done = await open(page, 'motion', { tempo: '5' })
		const button = trigger(page, 'How does the panel move?')
		// Close mid-open.
		await startPanelFrames(page)
		await button.click()
		await panelBetween(page, 40, 100, false)
		await button.click()
		await panelGone(page)
		let frames = (await stopPanelFrames(page)).filter((f) => f.present)
		let turn = frames.findIndex((f) => f.ending)
		expect(turn).toBeGreaterThan(0)
		expect(frames[turn]!.height).toBeGreaterThan(40)
		expect(largestStep(frames)).toBeLessThan(30)
		expect(frames.at(-1)!.height).toBeLessThanOrEqual(1)
		// Open mid-close: the same panel comes back, growing from its height.
		await button.click()
		await panelSettled(page)
		const full = (await region(page, 'How does the panel move?').boundingBox())!
			.height
		await startPanelFrames(page)
		await button.click()
		await panelBetween(page, 30, full - 50, true)
		await button.click()
		await panelSettled(page)
		frames = await stopPanelFrames(page)
		expect(frames.every((f) => f.present)).toBe(true)
		turn = frames.findIndex(
			(f, i) => i > 0 && !f.ending && frames[i - 1]!.ending,
		)
		expect(turn).toBeGreaterThan(0)
		expect(frames[turn]!.height).toBeGreaterThan(30)
		expect(largestStep(frames)).toBeLessThan(30)
		expect(frames.at(-1)!.height).toBeCloseTo(full, 0)
		done()
	})

	for (const tempo of ['1', '5'] as const) {
		test(`at ${tempo}× the panel opens for the fast spring and its text fades in for the fast exit time`, async ({
			page,
		}) => {
			const done = await open(page, 'motion', { tempo })
			const button = trigger(page, 'How does the panel move?')
			const spring = tokenMs('fastSpringDuration', tempo)
			const fade = tokenMs('fastExit', tempo)
			const frame = await startTimes(page)
			await button.click()
			await panelSettled(page)
			const times = await takeTimes(page)
			const started = times.find(
				(e) => e.part === 'panel' && e.type === 'transitionstart',
			)!
			// The duration the panel runs on is the token's at this tempo.
			const [height, opacity] = durationsMs(started.duration)
			expect(height).toBeCloseTo(spring, 0)
			expect(opacity).toBeCloseTo(fade, 0)
			// And it lasts that long.
			const panel = { part: 'panel' } as const
			lasts(
				span(
					times,
					{ ...panel, type: 'transitionstart', property: 'height' },
					{ ...panel, type: 'transitionend', property: 'height' },
				),
				spring,
				frame,
				'height',
			)
			lasts(
				span(
					times,
					{ ...panel, type: 'transitionstart', property: 'opacity' },
					{ ...panel, type: 'transitionend', property: 'opacity' },
				),
				fade,
				frame,
				'opacity',
			)
			done()
		})

		test(`at ${tempo}× the panel closes for the fast exit and is removed when it ends`, async ({
			page,
		}) => {
			const done = await open(page, 'motion', { tempo })
			const button = trigger(page, 'How does the panel move?')
			const exit = tokenMs('fastExit', tempo)
			await button.click()
			await panelSettled(page)
			const frame = await startTimes(page)
			await button.click()
			await panelGone(page)
			const times = await takeTimes(page)
			const started = times.find(
				(e) =>
					e.part === 'panel' &&
					e.type === 'transitionstart' &&
					e.property === 'height',
			)!
			// The exit runs on the token's time, the fade on two thirds of it.
			const [height, opacity] = durationsMs(started.duration)
			expect(height).toBeCloseTo(exit, 0)
			expect(opacity).toBeCloseTo((exit * 2) / 3, 0)
			// From the moment the height starts falling to the moment UI SDK
			// removes the panel: the exit's time.
			lasts(
				span(
					times,
					{ type: 'transitionstart', part: 'panel', property: 'height' },
					{ type: 'removed', part: 'panel' },
				),
				exit,
				frame,
				'exit to unmount',
			)
			lasts(
				span(
					times,
					{ type: 'transitionstart', part: 'panel', property: 'opacity' },
					{ type: 'transitionend', part: 'panel', property: 'opacity' },
				),
				(exit * 2) / 3,
				frame,
				'fade out',
			)
			done()
		})

		test(`at ${tempo}× the chevron turns for the fast spring, both ways`, async ({
			page,
		}) => {
			const done = await open(page, 'motion', { tempo })
			const button = trigger(page, 'How does the panel move?')
			const spring = tokenMs('fastSpringDuration', tempo)
			const turn = { part: 'chevron', property: 'rotate' } as const
			for (const expanded of ['true', 'false']) {
				const frame = await startTimes(page)
				await button.click()
				await expect(button).toHaveAttribute('aria-expanded', expanded)
				await expect
					.poll(async () =>
						(
							await page.evaluate(
								() => (window as unknown as { __times: TimeEvent[] }).__times,
							)
						).some((e) => e.part === 'chevron' && e.type === 'transitionend'),
					)
					.toBe(true)
				const times = await takeTimes(page)
				expect(
					durationsMs(times.find((e) => e.part === 'chevron')!.duration)[0],
				).toBeCloseTo(spring, 0)
				lasts(
					span(
						times,
						{ ...turn, type: 'transitionstart' },
						{ ...turn, type: 'transitionend' },
					),
					spring,
					frame,
					`turn to ${expanded === 'true' ? 'open' : 'closed'}`,
				)
			}
			done()
		})
	}

	// A turn is stepped on its own clock (tests/animation-clock.ts), never
	// sampled in wall time: a frame on a loaded machine can skip the angles
	// between.
	test('the chevron turns through the angles between rest and open', async ({
		page,
	}) => {
		const done = await open(page, 'motion')
		const button = trigger(page, 'How does the panel move?')
		expect(await css(chevron(button), 'transition-property')).toBe('rotate')
		await holdAnimations(
			page,
			'[data-slot="accordion-trigger"] > span[aria-hidden]',
			'now',
		)
		await button.click()
		const turn = await stepAnimation(
			chevron(button),
			(box) => Number.parseFloat(getComputedStyle(box).rotate) || 0,
		)
		expect(turn.name).toBe('rotate')
		expect(turn.duration).toBe(tokenMs('fastSpringDuration', '1'))
		const angles = turn.steps.map((step) => step.value)
		expect(angles[0]).toBeCloseTo(0, 1)
		for (const [i, angle] of angles.entries())
			if (i > 0) expect(angle).toBeGreaterThan(angles[i - 1]!)
		expect(angles[1]).toBeGreaterThan(15)
		expect(angles[3]).toBeLessThan(90)
		expect(angles.at(-1)).toBeCloseTo(90, 1)
		done()
	})

	test('an item that renders open turns its chevron from rest through the angles between to open', async ({
		page,
	}) => {
		const done = await open(page, 'motion')
		await holdAnimations(page, '[data-slot="accordion-trigger"] svg', 'now')
		await switchStory(page, story('fixture'))
		const turn = await stepAnimation(
			chevron(trigger(page, 'How does it open?')).locator('svg'),
			(svg) => {
				const degrees = (element: Element) => {
					const rotate = getComputedStyle(element).rotate
					return rotate === 'none' ? 0 : Number.parseFloat(rotate)
				}
				return degrees(svg) + degrees(svg.parentElement!)
			},
		)
		expect(turn.duration).toBe(tokenMs('fastSpringDuration', '1'))
		const angles = turn.steps.map((step) => step.value)
		expect(angles[0]).toBeCloseTo(0, 1)
		for (const [i, angle] of angles.entries())
			if (i > 0) expect(angle).toBeGreaterThan(angles[i - 1]!)
		expect(angles[1]).toBeGreaterThan(15)
		expect(angles[1]).toBeLessThan(80)
		expect(angles[3]).toBeLessThan(90)
		expect(angles.at(-1)).toBeCloseTo(90, 1)
		done()
	})

	for (const tempo of ['1', '5'] as const)
		test(`at ${tempo}× an item that renders open turns its chevron once as it mounts, for the fast spring; a toggle never replays it`, async ({
			page,
		}) => {
			const done = await open(page, 'motion', { tempo })
			const spring = tokenMs('fastSpringDuration', tempo)
			const { frames, glyph } = await sampleMountTurn(
				page,
				story('fixture'),
				'How does it open?',
			)
			// FF: from rest (0°) to open (90°), never back, with frames between.
			expect(frames[0]!.angle).toBeLessThanOrEqual(15)
			for (const [i, frame] of frames.entries())
				if (i > 0)
					expect(frame.angle).toBeGreaterThanOrEqual(frames[i - 1]!.angle - 0.5)
			// The angles between are the stepped test's above: sampled frames can
			// skip them on a loaded machine.
			expect(frames.at(-1)!.angle).toBeCloseTo(90, 1)
			// A closed row's chevron stays at rest the whole time.
			for (const frame of frames)
				for (const angle of frame.closed) expect(angle).toBeCloseTo(0, 1)
			// The turn runs on the fast spring's time at this tempo, and lasts it.
			const start = glyph.find((e) => e.type === 'animationstart')!
			const end = glyph.find((e) => e.type === 'animationend')!
			expect(durationsMs(start.duration)[0]).toBeCloseTo(spring, 0)
			const frame = (frames.at(-1)!.t - frames[0]!.t) / (frames.length - 1)
			lasts(end.t - start.t, spring, frame, 'mount turn')
			// Toggling the item turns the box (its transition); the glyph's mount
			// turn does not start again (its animationstart events, still logged,
			// after a few frames for an event to land).
			const how = trigger(page, 'How does it open?')
			for (const expanded of ['false', 'true']) {
				await how.click()
				await expect(how).toHaveAttribute('aria-expanded', expanded)
			}
			await page.evaluate(
				() =>
					new Promise<void>((resolve) => {
						let left = 10
						const tick = () =>
							--left ? requestAnimationFrame(tick) : resolve()
						requestAnimationFrame(tick)
					}),
			)
			const starts = await page.evaluate(
				() =>
					(window as unknown as { __glyph: { type: string }[] }).__glyph.filter(
						(e) => e.type === 'animationstart',
					).length,
			)
			expect(starts).toBe(1)
			expect(
				await chevron(how)
					.locator('svg')
					.evaluate((svg) => svg.getAnimations().length),
			).toBe(0)
			done()
		})

	test('collapsible={false}: a pointer press on the open trigger leaves it open', async ({
		page,
	}) => {
		const done = await open(page, 'fixture-fixed')
		const how = trigger(page, 'How does it open?')
		await expect(how).toHaveAttribute('aria-expanded', 'true')
		await expect(how).toHaveAttribute('aria-disabled', 'true')
		// Playwright refuses to click an aria-disabled button: press it where it
		// is on screen, as a user's pointer does.
		const box = (await how.boundingBox())!
		await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2)
		await expect(how).toBeFocused()
		await expect(how).toHaveAttribute('aria-expanded', 'true')
		await expect(region(page, 'How does it open?')).toBeVisible()
		// The same press on a closed trigger opens it and closes the other: the
		// coordinates reach the triggers.
		const why = (await trigger(page, 'Why a tint?').boundingBox())!
		await page.mouse.click(why.x + why.width / 2, why.y + why.height / 2)
		await expect(trigger(page, 'Why a tint?')).toHaveAttribute(
			'aria-expanded',
			'true',
		)
		await expect(how).toHaveAttribute('aria-expanded', 'false')
		done()
	})

	test('reduced motion: the height lands at once, the fade stays, the chevron does not turn', async ({
		page,
	}) => {
		await page.emulateMedia({ reducedMotion: 'reduce' })
		const done = await open(page, 'motion', { tempo: '5' })
		const button = trigger(page, 'How does the panel move?')
		expect(await css(chevron(button), 'transition-property')).toBe('none')
		await startPanelFrames(page)
		await button.click()
		await panelSettled(page)
		const frames = (await stopPanelFrames(page)).filter((f) => f.present)
		const full = frames.at(-1)!.height
		expect(frames.filter((f) => f.height > 1 && f.height < full - 1)).toEqual(
			[],
		)
		expect(
			await css(
				region(page, 'How does the panel move?'),
				'transition-property',
			),
		).toBe('opacity')
		expect(frames.some((f) => f.opacity > 0.02 && f.opacity < 0.98)).toBe(true)
		// An item that renders open shows its chevron open from its first frame.
		const mount = await sampleMountTurn(
			page,
			story('fixture'),
			'How does it open?',
		)
		for (const frame of mount.frames) expect(frame.angle).toBeCloseTo(90, 1)
		expect(mount.glyph).toEqual([])
		done()
	})

	test('right to left: the chevron points to the line end on the left and turns down', async ({
		page,
	}) => {
		const done = await open(page, 'rtl')
		const opened = trigger(page, 'مفتوح')
		const closed = trigger(page, 'مغلق')
		expect(await css(chevron(closed), 'rotate')).toBe('180deg')
		expect(await css(chevron(opened), 'rotate')).toBe('90deg')
		// The label starts at the right edge, the chevron sits on the left.
		const row = (await closed.boundingBox())!
		const glyph = (await chevron(closed).boundingBox())!
		expect(glyph.x - row.x).toBeLessThan(row.width / 2)
		done()
	})

	test.describe('forced colors', () => {
		test.use({ forcedColors: 'active' })
		test('the ring stays an outline and a disabled row reads as GrayText', async ({
			page,
		}) => {
			const done = await open(page, 'disabled')
			const history = trigger(page, 'Can I access my account history?')
			await history.focus()
			await page.keyboard.press('Shift+Tab')
			await page.keyboard.press('Tab')
			await expect(history).toBeFocused()
			const system = (name: string) =>
				page.evaluate((name) => {
					const probe = document.createElement('div')
					probe.style.color = name
					document.body.append(probe)
					const color = getComputedStyle(probe).color
					probe.remove()
					return color
				}, name)
			// Forced colors drop box-shadow and backgrounds: the ring is an
			// outline in a system color.
			expect(await css(history, 'outline-style')).toBe('solid')
			expect(await css(history, 'outline-width')).toBe('1px')
			expect(await css(history, 'outline-color')).toBe(
				await system('Highlight'),
			)
			const gray = await system('GrayText')
			expect(
				await css(label(trigger(page, 'Premium feature information')), 'color'),
			).toBe(gray)
			expect(await css(label(history), 'color')).not.toBe(gray)
			done()
		})
	})

	test('controller: expand and collapse all from outside; a refused close keeps every item open', async ({
		page,
	}) => {
		const done = await open(page, 'controller')
		const value = page.locator('[data-readout="value"]')
		const reason = page.locator('[data-readout="reason"]')
		await expect(value).toHaveText('week-1')
		await page.getByRole('button', { name: 'Expand all' }).click()
		await expect(value).toHaveText('week-1,week-2,week-3')
		await expect(reason).toHaveText('imperative')
		await expect(page.getByRole('region')).toHaveCount(3)
		// Week 3 refuses to close, which cancels the whole change.
		await page.getByRole('button', { name: 'Collapse all' }).click()
		await expect(page.getByRole('region')).toHaveCount(3)
		await expect(value).toHaveText('week-1,week-2,week-3')
		await trigger(page, 'Week 1: Foundations').click()
		await expect(value).toHaveText('week-2,week-3')
		await expect(reason).toHaveText('trigger-press')
		await expect(region(page, 'Week 1: Foundations')).toHaveCount(0)
		done()
	})

	test('the controlled docs example: multiple items stay open and onValueChange reports the array', async ({
		page,
	}) => {
		const done = await open(page, 'controlled')
		const value = page.locator('[data-readout="accordion"]')
		await expect(value).toHaveText('')
		await trigger(page, 'First Section').click()
		await trigger(page, 'Second Section').click()
		await expect(page.getByRole('button', { expanded: true })).toHaveCount(2)
		await expect(value).toHaveText('item-1,item-2')
		done()
	})

	test('keepMounted keeps a closed panel and its draft', async ({ page }) => {
		const done = await open(page, 'keep-mounted')
		await page.getByRole('textbox', { name: 'Message' }).fill('Draft reply')
		await trigger(page, 'Formatting').click()
		await expect(page.getByRole('textbox', { name: 'Message' })).toBeHidden()
		await expect(
			page.getByRole('textbox', { name: 'Message', includeHidden: true }),
		).toHaveCount(1)
		// The closed region itself, by role and name outside the accessibility
		// tree. Not `exact`: hidden, its name also takes the trigger's
		// aria-hidden semibold copy ("Reply to this thread Reply to this thread").
		const kept = page.getByRole('region', {
			name: 'Reply to this thread',
			includeHidden: true,
		})
		await expect(kept).toHaveCount(1)
		await expect(kept).toBeHidden()
		await expect(kept).toHaveAttribute('id', /./)
		await expect(trigger(page, 'Reply to this thread')).toHaveAttribute(
			'aria-controls',
			(await kept.getAttribute('id'))!,
		)
		await trigger(page, 'Reply to this thread').click()
		await expect(page.getByRole('textbox', { name: 'Message' })).toHaveValue(
			'Draft reply',
		)
		done()
	})

	test('hiddenUntilFound keeps closed panels findable; a link into one opens it', async ({
		page,
	}) => {
		const done = await open(page, 'find-in-page')
		const panels = page.locator('[data-slot="accordion-panel"]')
		await expect(panels).toHaveCount(2)
		await expect(panels.first()).toHaveAttribute('hidden', 'until-found')
		await page
			.getByRole('link', { name: 'Jump to the refund timeline' })
			.click()
		await expect(trigger(page, 'Refunds')).toHaveAttribute(
			'aria-expanded',
			'true',
		)
		await expect(page.getByText('Timeline: your bank')).toBeVisible()
		done()
	})

	test('a nested accordion keeps its own items under lower headings', async ({
		page,
	}) => {
		const done = await open(page, 'nested')
		await expect(
			page.getByRole('heading', { level: 3, name: 'Billing' }),
		).toBeVisible()
		await expect(
			page.getByRole('heading', { level: 4, name: 'Invoices' }),
		).toBeVisible()
		await trigger(page, 'Invoices').click()
		await expect(region(page, 'Invoices')).toBeVisible()
		await expect(trigger(page, 'Billing')).toHaveAttribute(
			'aria-expanded',
			'true',
		)
		done()
	})

	test('a disabled accordion marks its root and opens nothing', async ({
		page,
	}) => {
		const done = await open(page, 'disabled')
		const frozen = page.locator('[data-slot="accordion"][data-disabled]')
		await expect(frozen).toHaveCount(1)
		await trigger(page, 'Another frozen section').click({ force: true })
		await expect(trigger(page, 'Another frozen section')).toHaveAttribute(
			'aria-expanded',
			'false',
		)
		done()
	})

	test('native attributes, handlers, render, icon and size reach the parts, the app first', async ({
		page,
	}) => {
		const done = await open(page, 'native-props')
		const root = page.getByTestId('native-accordion')
		await expect(root).toHaveAttribute('data-slot', 'accordion')
		await expect(root).toHaveCSS('margin-inline-start', '2px')
		await expect(page.locator('#native-item')).toHaveAttribute(
			'data-probe',
			'item',
		)
		await expect(page.locator('[data-probe="header"]')).toHaveAttribute(
			'data-slot',
			'accordion-header',
		)
		const native = trigger(page, 'Native trigger')
		await expect(native).toHaveAttribute('data-probe', 'trigger')
		// The custom icon replaces the chevron.
		await expect(chevron(native).locator('svg path')).toHaveCount(2)
		// `size="compact"` pins the row to the compact density.
		expect(await css(native, 'padding-top')).not.toBe('8px')
		await native.focus()
		await page.keyboard.press('Enter')
		await expect(page.locator('[data-readout="keys"]')).toHaveText('Enter')
		await expect(region(page, 'Native trigger')).toHaveAttribute(
			'id',
			'native-panel',
		)
		await expect(region(page, 'Native trigger')).toHaveAttribute(
			'data-probe',
			'panel',
		)
		await native.click()
		await expect(page.locator('[data-readout="presses"]')).toHaveText('2')
		// The app's click runs first: preventDefault keeps UI SDK from toggling.
		const prevented = trigger(page, 'Prevented trigger')
		await prevented.click()
		await expect(prevented).toHaveAttribute('aria-expanded', 'false')
		// `render` and a class function of the trigger's state; the panel's
		// children as a function of its state.
		const rendered = page.getByTestId('rendered-trigger')
		await expect(rendered).toHaveClass(/app-closed/)
		await rendered.click()
		await expect(rendered).toHaveClass(/app-open/)
		await expect(page.getByText('Panel 3 is open')).toBeVisible()
		done()
	})

	test('unmounting leaves no accordion part alive', async ({ page }) => {
		const done = await open(page, 'motion')
		await skipOnDevServer(page)
		for (let round = 0; round < 6; round++) {
			await trigger(page, 'How does the panel move?').click()
			await trigger(page, 'And a short one?').hover()
			await switchStory(page, 'fluid-button--variants')
			await page.waitForFunction(
				() => !document.querySelector('[data-slot="accordion"]'),
			)
			await switchStory(page, story('motion'))
			await page.waitForFunction(
				() => !!document.querySelector('[data-slot="accordion"]'),
			)
		}
		await switchStory(page, 'fluid-button--variants')
		await page.waitForFunction(
			() => !document.querySelector('[data-slot="accordion"]'),
		)
		await expect
			.poll(() => detachedElements(page, '[data-slot^="accordion"]'))
			.toBe(0)
		done()
	})

	test('the leak check sees an accordion something still holds', async ({
		page,
	}) => {
		await openStory(page, story('motion'))
		await skipOnDevServer(page)
		await page.evaluate(() => {
			;(globalThis as { held?: Element | null }).held = document.querySelector(
				'[data-slot="accordion"]',
			)
		})
		await switchStory(page, 'fluid-button--variants')
		await page.waitForFunction(
			() => !document.querySelector('[data-slot="accordion"]'),
		)
		// One held node keeps its detached tree: the root's two items.
		expect(await detachedElements(page, '[data-slot="accordion-item"]')).toBe(2)
	})
})

test.describe('composed from the layers', () => {
	test('the same headings, buttons, regions, expanded state and keys as the pre-bound accordion', async ({
		page,
	}) => {
		const done = await open(page, 'composed-from-the-layers')
		for (const name of ['Composed', 'Pre-bound']) {
			const scope = page.locator(`[data-key="${name.toLowerCase()}"]`)
			await expect(scope.getByRole('heading', { level: 3 })).toHaveCount(3)
			await expect(
				scope.locator('[data-slot="accordion-trigger"] svg'),
			).toHaveCount(3)
			const shipping = trigger(scope, 'Shipping')
			await expect(shipping).toHaveAttribute('aria-expanded', 'true')
			await expect(region(scope, 'Shipping')).toHaveText(
				`${name}: Shipping terms`,
			)
			await trigger(scope, 'Returns').click()
			await expect(trigger(scope, 'Returns')).toHaveAttribute(
				'aria-expanded',
				'true',
			)
			await expect(region(scope, 'Returns')).toHaveText(
				`${name}: Returns terms`,
			)
			const warranty = trigger(scope, 'Warranty')
			await warranty.focus()
			await page.keyboard.press('Enter')
			await expect(warranty).toHaveAttribute('aria-expanded', 'true')
			await expect(region(scope, 'Warranty')).toBeVisible()
			await page.keyboard.press('Space')
			await expect(warranty).toHaveAttribute('aria-expanded', 'false')
			await expect(region(scope, 'Warranty')).toHaveCount(0)
		}
		done()
	})
})
