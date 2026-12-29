import type { Page } from '@playwright/test'

// A per-frame sampler for popup motion (the Popover pilot's motion evidence and
// the conformance "the exit plays fully" assertions). One sample per animation
// frame, read in a requestAnimationFrame callback, so each sample is the style
// of the frame about to paint, at the document timeline's time. Every read is
// in the page and re-queries the content by selector: no Playwright handle
// keeps a removed node alive, and a removed node reads as absent.

export type Frame = {
	/**
	 * Performance.now() in the frame's rAF callback, ms. Not the rAF timestamp:
	 * under DevTools slow motion (CDP Animation.setPlaybackRate) that runs on the
	 * slowed animation clock while event times stay on the wall clock.
	 */
	t: number
	present: boolean
	opacity: number
	/** TranslateY and scaleY from the computed matrix */
	y: number
	sy: number
	starting: boolean
	ending: boolean
	open: boolean
	inert: boolean
	side: string | null
}

/** A user event the sampler saw (capture phase on window), same clock. */
export type FrameEvent = { type: string; key?: string; t: number }

type Sampler = {
	frames: Frame[]
	events: FrameEvent[]
	stop: boolean
}

/** Starts sampling `selector` every frame, and logs clicks and keys. */
export async function startFrames(page: Page, selector: string) {
	await page.evaluate((selector) => {
		const state: Sampler = { frames: [], events: [], stop: false }
		;(window as unknown as { __popupFrames: Sampler }).__popupFrames = state
		const log = (event: Event) =>
			state.events.push({
				type: event.type,
				key: (event as KeyboardEvent).key,
				t: event.timeStamp,
			})
		window.addEventListener('click', log, true)
		window.addEventListener('keydown', log, true)
		const parse = (transform: string) => {
			if (!transform || transform === 'none') return { y: 0, sy: 1 }
			const m = transform.match(/matrix(3d)?\(([^)]+)\)/)
			if (!m) return { y: Number.NaN, sy: Number.NaN }
			const v = m[2]!.split(',').map(Number)
			return m[1] ? { y: v[13]!, sy: v[5]! } : { y: v[5]!, sy: v[3]! }
		}
		const tick = () => {
			const now = performance.now()
			if (state.stop) {
				window.removeEventListener('click', log, true)
				window.removeEventListener('keydown', log, true)
				return
			}
			const el = document.querySelector<HTMLElement>(selector)
			const shown =
				!!el &&
				el.isConnected &&
				!el.hidden &&
				!el.closest('[hidden]') &&
				getComputedStyle(el).display !== 'none'
			const style = shown ? getComputedStyle(el!) : null
			const pose = parse(style?.transform ?? 'none')
			state.frames.push({
				t: now,
				present: shown,
				opacity: style ? Number(style.opacity) : 0,
				y: pose.y,
				sy: pose.sy,
				starting: !!el?.hasAttribute('data-starting-style'),
				ending: !!el?.hasAttribute('data-ending-style'),
				open: !!el?.hasAttribute('data-open'),
				inert: !!el?.inert,
				side: el?.getAttribute('data-side') ?? null,
			})
			requestAnimationFrame(tick)
		}
		requestAnimationFrame(tick)
	}, selector)
}

/** Stops the sampler; frames and events since `startFrames`. */
export async function stopFrames(
	page: Page,
): Promise<{ frames: Frame[]; events: FrameEvent[] }> {
	return page.evaluate(() => {
		const state = (window as unknown as { __popupFrames: Sampler })
			.__popupFrames
		state.stop = true
		return { frames: state.frames, events: state.events }
	})
}

/** Frames and events so far, without stopping. */
export async function readFrames(
	page: Page,
): Promise<{ frames: Frame[]; events: FrameEvent[] }> {
	return page.evaluate(() => {
		const state = (window as unknown as { __popupFrames: Sampler })
			.__popupFrames
		return { frames: [...state.frames], events: [...state.events] }
	})
}

// Phase waits: wait on the motion itself, never on a fixed time, so a slow
// machine or another refresh rate does not change what is observed.

/**
 * Every element matching `selector` is at rest: no starting or ending style and
 * no running time-based animation or transition. Vacuously true when none is in
 * the page (a closed popup has left it). Animations on another timeline are not
 * motion that ends (a sheet's scroll-driven progress runs as long as the sheet
 * is open).
 */
export async function waitSettled(page: Page, selector: string) {
	await page.waitForFunction((selector) => {
		for (const el of document.querySelectorAll<HTMLElement>(selector))
			if (
				el.hasAttribute('data-starting-style') ||
				el.hasAttribute('data-ending-style') ||
				el
					.getAnimations()
					.some(
						(a) =>
							a.playState === 'running' && a.timeline === document.timeline,
					)
			)
				return false
		return true
	}, selector)
}

/** No element matching `selector` is in the page. */
export async function waitGone(page: Page, selector: string) {
	await page.waitForFunction(
		(selector) => !document.querySelector(selector),
		selector,
	)
}

/**
 * The element is mid-flight: its computed opacity is strictly between `above`
 * and `below` while it enters (`phase: 'enter'`) or exits (`'exit'`, with
 * `data-ending-style`). Polled every frame, so it holds at any refresh rate as
 * long as the motion lasts several frames (stretch it with the `tempo`
 * global).
 */
export async function waitMidFlight(
	page: Page,
	selector: string,
	phase: 'enter' | 'exit',
	above = 0.2,
	below = 0.8,
) {
	await page.waitForFunction(
		({ selector, phase, above, below }) => {
			const el = document.querySelector<HTMLElement>(selector)
			if (!el || el.hasAttribute('data-ending-style') !== (phase === 'exit'))
				return false
			const opacity = Number(getComputedStyle(el).opacity)
			return opacity > above && opacity < below
		},
		{ selector, phase, above, below },
		{ polling: 'raf' },
	)
}
