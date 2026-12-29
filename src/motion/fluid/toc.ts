// The table of contents' rail (FF registry/default/table-of-contents.tsx,
// craft.md#table-of-contents): CSS cannot open a list around the row under the
// pointer, keep it inside the view, magnify it from the rail on one shared
// spring, glide one mark along the bars, or window a rail cut to its view.
// Public as `@celados/glaze/motion/toc`.
//
// One value, 0 to 1, opens the list (`spread`, on the moderate spring, back on
// its exit tween); the mark is two values (its head on the fast spring, its
// tail closing on where the head was last drawn). They are written once per
// frame as variables on the rail (`--toc-*`, see src/styles/toc.stylex.ts),
// and every row reads its place, scale and tone from them in CSS: no
// animation per row, no layout animated, and a turn back mid-way starts from
// the frame it is on. Only a rail or list cut to its view writes per row (the
// bars' edge fade, the labels' clip while scaling).
//
// The open state lives here with the placement and timing it is made of (where
// it opens, from which row, when): a mouse rests 100ms to open it and it closes
// 150ms after leaving, a tap opens it at once, a press elsewhere or a pick
// closes it, keyboard focus landing on a link opens it around that link, and
// arrows, Home, End and Escape move or close. It is written as `data-open` on
// the rail; nothing mounts or unmounts.
//
// Framework-neutral: rows are found by `data-slot` and their index by
// `data-fluid-hover-index`; the current section comes in through `aim`.

import {
	animate,
	frame,
	motionValue,
	type AnimationPlaybackControls,
} from 'motion'

import type { LayerStyle } from './layer'

import { size } from '../../styles/tokens.stylex'
import { createFluidHoverController } from './fluid-hover-controller'
import { syncRows } from './rows'
import {
	prefersReducedMotion,
	resolveExit,
	resolvePx,
	resolveSpring,
} from './springs'

export type TocMotionOptions = {
	/** The hover highlight's look, `{ class, style }` (`tocStyle({ side }).highlight()`). */
	highlight: LayerStyle
	/**
	 * What scrolls the headings: an element, or `null` for the window
	 * (`createToc().scroller`). The rail is cut to its height and the open list
	 * kept inside it.
	 */
	scroller: () => HTMLElement | null
	/** Called when the list opens or closes. */
	onOpenChange?: (open: boolean) => void
}

export type TocMotion = {
	/** Glides the mark to row `index`; `-1` takes it off the rail. Reduced motion puts it there. */
	aim: (index: number) => void
	/**
	 * A link was followed: the list closes, and stays closed while the pointer
	 * stays on the rail (it folded back under it). Coming back onto the rail
	 * from anywhere off it opens it again, as a click on the rail does.
	 */
	pick: () => void
	/** Closes the list. */
	close: () => void
	/** Removes every listener, animation and generated element. */
	destroy: () => void
}

/** Rows of one fluid hover scope sit 2px apart; the list pads 4px. */
const GAP = 2
const PAD = 4
/** Where the mark waits while no section is current: off the rail. */
const MARK_OFF = -2
/** A frame counts for this long at most, so a tail that waited out a stall still takes frames to close. */
const TRAIL_FRAME = 32
/** Space kept between the open list and the edges of the view. */
const EDGE = 8
/** Space a rail cut to its view keeps from the view's top and bottom (the 24px it sits from the side). */
const RAIL_EDGE = 24
/** A rail cut to its view still shows this many bars. */
const RAIL_MIN_BARS = 4
/** How much of a cut rail's edge the bars fade over. */
const FADE = 32
/** Dropdown's hover delays: a mouse rests this long before the rail opens, and it closes this long after leaving. */
const OPEN_DELAY = 100
const CLOSE_DELAY = 150
/** The share of the opening by which the list is whole, while still close to the rail's size. */
const SHOWN_BY = 0.3
/** The bars are gone once the list is this much there: well ahead of it. */
const BARS_UNTIL = 0.4
/** How far past the rail a pointer still counts as on it (its hit area). */
const REACH = 8

const LINK = '[data-fluid-hover-index]'
const ROW_INDEX = 'data-fluid-hover-index'

const clamp = (value: number, min: number, max: number) =>
	Math.min(Math.max(value, min), max)
/** How far `value` is from `from` to `to`, 0 to 1. */
const ramp = (value: number, from: number, to: number) =>
	clamp((value - from) / (to - from), 0, 1)

/** How much larger an element is drawn than laid out: rects are drawn px, transforms layout px. */
function drawnScale(element: HTMLElement) {
	return element.offsetHeight
		? element.getBoundingClientRect().height / element.offsetHeight
		: 1
}

/** Whether focus got there from the keyboard. Browsers without the selector count every focus. */
function isFocusVisible(element: Element) {
	try {
		return element.matches(':focus-visible')
	} catch {
		return true
	}
}

/** How visible the bar centered `at` px down a cut rail is: 1, falling to 0 across the fade at an edge with more bars past it. */
function railFade(at: number, height: number, scroll: number, hidden: number) {
	let shown = 1
	if (scroll > 0) shown = Math.min(shown, at / FADE)
	if (scroll < hidden) shown = Math.min(shown, (height - at) / FADE)
	return clamp(shown, 0, 1)
}

/** How far a cut rail is scrolled to hold the bar at `at` at its middle, in whole px (bars stay sharp). */
function railScrollAt(
	at: number,
	pitch: number,
	height: number,
	hidden: number,
) {
	return hidden > 0
		? Math.round(clamp((at + 0.5) * pitch - height / 2, 0, hidden))
		: 0
}

/**
 * Attaches the rail's motion and open state to a Toc's `<nav>`.
 *
 * Requires the structure `@celados/glaze/stylex/toc` documents: the panel
 * (`data-slot="toc-panel"`), the surface (`toc-surface`), a ScrollArea viewport
 * around the list (`toc-list`), and per row a link (`toc-link`, with
 * `data-fluid-hover-index` and `href="#id"`) holding its bar (`toc-bar`) and
 * label (`toc-label`, with `toc-text`), `data-side` on the rail. Rows may come
 * and go. Writes `data-open` and `data-cut` on the rail, the `--toc-*`
 * variables, the panel's, surface's and list's transforms, and the hover
 * highlight. Returns the handle; `destroy` is the cleanup.
 */
export function attachToc(
	nav: HTMLElement,
	options: TocMotionOptions,
): TocMotion {
	const panel = nav.querySelector<HTMLElement>('[data-slot="toc-panel"]')!
	const surface = nav.querySelector<HTMLElement>('[data-slot="toc-surface"]')!
	const list = nav.querySelector<HTMLElement>('[data-slot="toc-list"]')!
	const viewport =
		list.closest<HTMLElement>('[data-slot="scroll-area-viewport"]') ??
		list.parentElement!

	const links = () => Array.from(list.querySelectorAll<HTMLElement>(LINK))

	// ── Geometry ───────────────────────────────────────────────────────────
	// The size theme's values where the rail sits, read again when the rows
	// resize (a theme switched under it).
	let row = 28
	let pitch = 10
	let count = 0
	let view = 0
	let railHeight = 0
	let railHidden = 0
	const readGeometry = () => {
		row = resolvePx(nav, size.segmentItem, 28)
		pitch = resolvePx(nav, size.tocPitch, 10)
		count = links().length
	}
	const rowCenter = (index: number) => PAD + index * (row + GAP) + row / 2
	const restOffset = (index: number) =>
		index * pitch + pitch / 2 - rowCenter(index)
	const panelHeight = () => 2 * PAD + count * row + Math.max(0, count - 1) * GAP

	// ── Shared values ──────────────────────────────────────────────────────
	const head = motionValue(MARK_OFF)
	const tail = motionValue(MARK_OFF)
	const spread = motionValue(0)
	const fade = motionValue(0)
	const anchor = motionValue(0)
	const held = motionValue(0)
	let reduced = prefersReducedMotion()
	let open = false
	let folding = false
	let placement: { y: number; maxHeight: number | null } = {
		y: 0,
		maxHeight: null,
	}
	let lit: number | null = null

	const railScrollNow = () =>
		railScrollAt(head.get(), pitch, railHeight, railHidden)
	/** The height the open list is cut to: while it scrolls, and until it is back on the rail. */
	const cut = () =>
		(open && placement.maxHeight !== null) || folding
			? placement.maxHeight
			: null

	// ── Drawing ────────────────────────────────────────────────────────────
	const written = new Map<string, string>()
	const setVar = (name: string, value: string | null) => {
		if (written.get(name) === (value ?? '')) return
		written.set(name, value ?? '')
		if (value === null) nav.style.removeProperty(name)
		else nav.style.setProperty(name, value)
	}
	const fades = new WeakMap<HTMLElement, string>()
	const clips = new WeakMap<HTMLElement, string>()
	const draw = () => {
		const at = spread.get()
		const small = pitch / (row + GAP)
		const zoom = small + (1 - small) * at
		const shown = reduced ? fade.get() : ramp(at, 0, SHOWN_BY)
		const railScroll = railScrollNow()
		const anchorAt = anchor.get()
		const lift = lit ?? 0
		setVar('--toc-spread', String(at))
		setVar('--toc-zoom', String(zoom))
		setVar('--toc-shown', String(shown))
		setVar('--toc-bars', String(1 - ramp(shown, 0, BARS_UNTIL)))
		setVar('--toc-anchor', `${anchorAt}px`)
		setVar('--toc-rail-scroll', `${railScroll}px`)
		setVar('--toc-y', `${placement.y}px`)
		setVar('--toc-head', String(head.get()))
		setVar('--toc-tail', String(tail.get()))
		setVar('--toc-lit-y', `${(1 - at) * restOffset(lift)}px`)
		setVar('--toc-lit-origin', `${rowCenter(lift)}px`)
		const cutTo = cut()
		setVar('--toc-cut', cutTo === null ? null : `${cutTo}px`)
		panel.style.transform = `translateY(${at * placement.y}px)`
		// The card is scaled with its rows from the rail's edge: closed, its top
		// sits where that puts every row on its bar's line.
		surface.style.transform = `translateY(${
			(1 - at) * (pitch / 2 - railScroll - small * (PAD + row / 2 - anchorAt))
		}px) scale(${zoom})`
		// What is left of the list's scroll, and of the cut rail's: its window
		// follows the mark's head, and the list lets go of it as it opens.
		list.style.transform = `translateY(${held.get() - at * anchorAt - (1 - at) * railScroll}px)`
		const rows = links()
		// A rail cut to its view fades at an edge with more bars past it.
		rows.forEach((link, index) => {
			const bar = link.querySelector<HTMLElement>('[data-slot="toc-bar"]')
			if (!bar) return
			const value =
				railHidden > 0
					? String(
							railFade(
								(index + 0.5) * pitch - railScroll,
								railHeight,
								railScroll,
								railHidden,
							),
						)
					: ''
			if (fades.get(bar) === value) return
			fades.set(bar, value)
			if (value) bar.style.setProperty('--toc-fade', value)
			else bar.style.removeProperty('--toc-fade')
		})
		// Text never shows past the card: a list cut to its view is cropped by
		// its scroller only at full size, so while it scales each label is cut
		// to the view itself.
		rows.forEach((link, index) => {
			const label = link.querySelector<HTMLElement>('[data-slot="toc-label"]')
			if (!label) return
			let clip = 'none'
			if (cutTo && at < 1) {
				const top = rowCenter(index) - anchorAt
				const bottom = cutTo - top
				const half = row / 2
				if (top <= -half || bottom <= -half) clip = 'inset(50% 0 50% 0)'
				else if (top < half || bottom < half)
					clip = `inset(max(0px, calc(50% - ${top}px)) 0 max(0px, calc(50% - ${bottom}px)) 0)`
			}
			if (clips.get(label) === clip) return
			clips.set(label, clip)
			label.style.clipPath = clip === 'none' ? '' : clip
		})
	}
	let scheduled = false
	const schedule = () => {
		if (scheduled) return
		scheduled = true
		frame.render(() => {
			scheduled = false
			draw()
		})
	}
	const unsubscribe = [head, tail, spread, fade, anchor, held].map((value) =>
		value.on('change', schedule),
	)

	// ── The view ───────────────────────────────────────────────────────────
	// More headings than the view has room for: the rail is cut to the view's
	// height less 24px a side and becomes a window on its bars.
	const readView = () => {
		const scroller = options.scroller()
		view = scroller ? scroller.clientHeight : window.innerHeight
		const barsHeight = count * pitch
		railHeight =
			view > 0
				? Math.min(
						barsHeight,
						Math.max(view - 2 * RAIL_EDGE, RAIL_MIN_BARS * pitch),
					)
				: barsHeight
		railHidden = barsHeight - railHeight
		if (railHidden > 0) {
			nav.style.height = `${railHeight}px`
			nav.setAttribute('data-cut', '')
		} else {
			nav.style.removeProperty('height')
			nav.removeAttribute('data-cut')
		}
		schedule()
	}
	const refresh = () => {
		readGeometry()
		readView()
		watch()
	}
	// Watched: the element that scrolls the headings and the content around the
	// first heading (a pane that starts to scroll as it grows), the rows (a
	// size theme switched), and the window.
	const resizes =
		typeof ResizeObserver !== 'undefined'
			? new ResizeObserver(() => refresh())
			: null
	let watched: Element[] = []
	const watch = () => {
		const first = links()[0]?.getAttribute('href')?.slice(1)
		const heading = first
			? document.getElementById(decodeURIComponent(first))
			: null
		const next = [
			options.scroller(),
			heading?.parentElement ?? null,
			list,
		].filter((element): element is HTMLElement => !!element)
		if (
			next.length === watched.length &&
			next.every((element, i) => element === watched[i])
		)
			return
		for (const element of watched) resizes?.unobserve(element)
		for (const element of next) resizes?.observe(element)
		watched = next
	}
	window.addEventListener('resize', refresh)

	// ── The fluid hover ────────────────────────────────────────────────────
	const hover = createFluidHoverController(list, viewport, {
		axis: 'y',
		gapClick: true,
		highlight: options.highlight,
		onActiveChange(index) {
			lit = index
			schedule()
		},
	})
	const releaseRows = syncRows(list, hover)
	// Rows coming and going change the rail's length.
	const rowsChange = new MutationObserver(() => refresh())
	rowsChange.observe(list, { childList: true, subtree: true })

	// ── The mark ───────────────────────────────────────────────────────────
	let aimed = -1
	let markAnimation: AnimationPlaybackControls | null = null
	// The tail closes on where the head stood the frame before, never on where
	// it stands: what the head crossed since is still inside the mark when that
	// frame is drawn, however long the frame took. It closes by 1/e in a
	// quarter of the moderate spring: within 2% of the head over its length.
	const trail = { frame: 0, seen: 0, time: 0 }
	const follow = () => {
		if (trail.frame) return
		const length = (resolveSpring(nav, 'moderate').duration * 1000) / 4
		trail.seen = head.get()
		trail.time = performance.now()
		const step = (now: number) => {
			const reach = trail.seen
			const from = tail.get()
			const elapsed = clamp(now - trail.time, 0, TRAIL_FRAME)
			trail.seen = head.get()
			trail.time = now
			if (!head.isAnimating() && Math.abs(trail.seen - from) < 0.01) {
				tail.set(trail.seen)
				trail.frame = 0
				return
			}
			tail.set(from + (reach - from) * (1 - Math.exp(-elapsed / length)))
			trail.frame = requestAnimationFrame(step)
		}
		trail.frame = requestAnimationFrame(step)
	}
	const aim = (index: number) => {
		const from = aimed
		if (index === from) return
		aimed = index
		if (index < 0 || from < 0 || prefersReducedMotion()) {
			markAnimation?.stop()
			const to = index < 0 ? MARK_OFF : index
			head.jump(to)
			tail.jump(to)
			return
		}
		markAnimation = animate(head, index, resolveSpring(nav, 'fast'))
		follow()
	}

	// ── Open and closed ────────────────────────────────────────────────────
	let spreading: AnimationPlaybackControls | null = null
	let pendingScroll = 0
	const setOpen = (next: boolean) => {
		if (next === open) return
		open = next
		nav.toggleAttribute('data-open', open)
		reduced = prefersReducedMotion()
		spreading?.stop()
		const to = open ? 1 : 0
		// Back on the rail, the list is whole again: read from the animation's
		// own end, which a stalled frame delays with it.
		const landed = () => {
			if (open) return
			spread.jump(0)
			folding = false
			schedule()
		}
		if (!reduced) {
			fade.jump(to)
			spreading = animate(spread, to, {
				...(open
					? resolveSpring(nav, 'moderate')
					: resolveExit(nav, 'moderate')),
				onComplete: landed,
			})
		} else {
			// Nothing scales: the list is put in place and fades in, and is put
			// away once it has faded out.
			if (open) spread.jump(1)
			spreading = animate(fade, to, {
				type: 'tween',
				ease: 'easeOut',
				duration: open
					? resolveSpring(nav, 'moderate').duration
					: resolveExit(nav, 'moderate').duration,
				onComplete: landed,
			})
		}
		if (open) {
			// A list that scrolls opens scrolled to the row pointed at; the list is
			// moved by what is left of that scroll as it travels.
			draw()
			viewport.scrollTop = pendingScroll
			pendingScroll = 0
			anchor.jump(viewport.scrollTop)
			held.jump(viewport.scrollTop)
		}
		schedule()
		options.onOpenChange?.(open)
	}

	/** The bar a height on screen falls on. */
	const indexAt = (clientY: number) => {
		const at =
			(clientY - nav.getBoundingClientRect().top) / drawnScale(nav) +
			railScrollNow()
		return clamp(Math.floor(at / pitch), 0, Math.max(0, count - 1))
	}

	/**
	 * Opens with row `index` held on its bar's line, so the row pointed at does
	 * not move, then brings the list back inside the view (or the scroll
	 * container) when that would push it past an edge. A mouse that opened it
	 * passes its height, and the row it ends up on lights at once: a pointer at
	 * rest sends no move to light it.
	 */
	const openAt = (index: number, pointerAt?: number) => {
		readGeometry()
		if (!count) return
		const rail = nav.getBoundingClientRect()
		const scale = drawnScale(nav)
		const bounds = options.scroller()?.getBoundingClientRect()
		const top = (Math.max(bounds?.top ?? 0, 0) - rail.top) / scale + EDGE
		const bottom =
			(Math.min(bounds?.bottom ?? window.innerHeight, window.innerHeight) -
				rail.top) /
				scale -
			EDGE
		const line = (index + 0.5) * pitch - railScrollNow()
		const center = rowCenter(index)
		const height = panelHeight()
		let y: number
		let maxHeight: number | null = null
		let scrollTo = 0
		if (height > bottom - top) {
			y = top
			maxHeight = bottom - top
			// The row stays on its line where the list can scroll that far, and
			// inside the view either way: a focused link may have a bar out of it.
			const reach = row / 2 + PAD
			const at = clamp(line - y, reach, Math.max(reach, maxHeight - reach))
			scrollTo = clamp(center - at, 0, height - maxHeight)
		} else {
			y = clamp(line - center, top, bottom - height)
		}
		folding = false
		pendingScroll = scrollTo
		placement = { y, maxHeight }
		setOpen(true)
		if (pointerAt === undefined) return
		const under = Math.floor(
			((pointerAt - rail.top) / scale - y + scrollTo - PAD) / (row + GAP),
		)
		if (under >= 0 && under < count) hover.setActive(under)
	}

	const close = () => {
		setOpen(false)
		hover.setActive(null)
		const scrolled = viewport.scrollTop
		viewport.scrollTop = 0
		// A second call finds the scroll already handed over.
		if (!scrolled && !held.get()) return
		anchor.jump(scrolled)
		held.jump(0)
		if (scrolled) folding = true
		schedule()
	}

	// ── Pointer ────────────────────────────────────────────────────────────
	let openTimer = 0
	let closeTimer = 0
	let pointerY = 0
	let pointerInside = false
	let pointerType = 'mouse'
	// After a pick, a pointer still on the rail is no new hover: the list just
	// folded back onto it. The hold lasts while the pointer stays on the rail
	// (its reach included), read on each move since the click may have
	// scrolled a rail that scrolls with the page.
	let releasePick: (() => void) | null = null
	const holdClosed = () => {
		releasePick?.()
		const onMove = (event: PointerEvent) => {
			const rail = nav.getBoundingClientRect()
			const reach = REACH * drawnScale(nav)
			const { clientX: x, clientY: y } = event
			if (
				x >= rail.left - reach &&
				x <= rail.right + reach &&
				y >= rail.top - reach &&
				y <= rail.bottom + reach
			)
				return
			release()
		}
		const release = () => {
			document.removeEventListener('pointermove', onMove)
			releasePick = null
		}
		document.addEventListener('pointermove', onMove, { passive: true })
		releasePick = release
	}

	const onPointerEnter = (event: PointerEvent) => {
		pointerType = event.pointerType
		if (event.pointerType !== 'mouse') return
		pointerInside = true
		pointerY = event.clientY
		clearTimeout(closeTimer)
		if (open || releasePick) return
		clearTimeout(openTimer)
		openTimer = window.setTimeout(
			() => openAt(indexAt(pointerY), pointerY),
			OPEN_DELAY,
		)
	}
	const onPointerMove = (event: PointerEvent) => {
		pointerY = event.clientY
	}
	const onPointerLeave = (event: PointerEvent) => {
		if (event.pointerType !== 'mouse') return
		pointerInside = false
		clearTimeout(openTimer)
		clearTimeout(closeTimer)
		closeTimer = window.setTimeout(() => {
			// Keyboard focus inside holds it open on its own.
			const focused = document.activeElement
			if (focused && nav.contains(focused) && isFocusVisible(focused)) return
			close()
		}, CLOSE_DELAY)
	}
	const onPointerDown = (event: PointerEvent) => {
		pointerType = event.pointerType
	}
	const onClick = (event: MouseEvent) => {
		// A tap on the closed rail, or a click before the rest delay ran out,
		// opens it there. A link's own click is the link's.
		if (open || (event.target as Element).closest(LINK)) return
		clearTimeout(openTimer)
		releasePick?.()
		openAt(
			indexAt(event.clientY),
			pointerType === 'mouse' ? event.clientY : undefined,
		)
	}
	// A press anywhere else closes it: the way out on a touch screen, where
	// nothing ever leaves.
	const onDocumentPointerDown = (event: PointerEvent) => {
		if (open && !nav.contains(event.target as Node)) close()
	}

	// ── Keyboard ───────────────────────────────────────────────────────────
	const onFocusIn = (event: FocusEvent) => {
		const link = (event.target as Element).closest<HTMLElement>(LINK)
		if (!link) return
		// The highlight follows focus, as in a menu: in the open list it is the
		// focus indicator. Closed, only keyboard focus opens it.
		const index = Number(link.getAttribute(ROW_INDEX))
		if (!open && !isFocusVisible(link)) return
		if (!open) openAt(index)
		hover.setActive(index)
	}
	const onFocusOut = (event: FocusEvent) => {
		if (nav.contains(event.relatedTarget as Node | null)) return
		if (!pointerInside) close()
	}
	const onKeyDown = (event: KeyboardEvent) => {
		if (event.key === 'Escape') {
			if (!open) return
			event.stopPropagation()
			close()
			return
		}
		if (!['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key)) return
		const rows = links()
		const at = rows.indexOf(document.activeElement as HTMLElement)
		if (at < 0) return
		event.preventDefault()
		const next =
			event.key === 'Home'
				? 0
				: event.key === 'End'
					? rows.length - 1
					: clamp(at + (event.key === 'ArrowDown' ? 1 : -1), 0, rows.length - 1)
		rows[next]?.focus()
	}

	nav.addEventListener('pointerenter', onPointerEnter)
	nav.addEventListener('pointermove', onPointerMove)
	nav.addEventListener('pointerleave', onPointerLeave)
	nav.addEventListener('pointerdown', onPointerDown)
	nav.addEventListener('click', onClick)
	nav.addEventListener('focusin', onFocusIn)
	nav.addEventListener('focusout', onFocusOut)
	nav.addEventListener('keydown', onKeyDown)
	document.addEventListener('pointerdown', onDocumentPointerDown, true)

	refresh()
	draw()

	return {
		aim,
		pick() {
			clearTimeout(openTimer)
			holdClosed()
			close()
		},
		close,
		destroy() {
			clearTimeout(openTimer)
			clearTimeout(closeTimer)
			cancelAnimationFrame(trail.frame)
			releasePick?.()
			markAnimation?.stop()
			spreading?.stop()
			for (const stop of unsubscribe) stop()
			resizes?.disconnect()
			rowsChange.disconnect()
			window.removeEventListener('resize', refresh)
			nav.removeEventListener('pointerenter', onPointerEnter)
			nav.removeEventListener('pointermove', onPointerMove)
			nav.removeEventListener('pointerleave', onPointerLeave)
			nav.removeEventListener('pointerdown', onPointerDown)
			nav.removeEventListener('click', onClick)
			nav.removeEventListener('focusin', onFocusIn)
			nav.removeEventListener('focusout', onFocusOut)
			nav.removeEventListener('keydown', onKeyDown)
			document.removeEventListener('pointerdown', onDocumentPointerDown, true)
			releaseRows()
			hover.destroy()
		},
	}
}
