// Fluid hover (FF registry/default/hooks/use-fluid-hover.ts and
// fluid-hover-highlight.tsx): one highlight per list. The item under the
// pointer lights (the innermost, when items nest); empty space puts the
// highlight out. With `nearest`, the item whose center is nearest the pointer
// wins instead (an item containing it always wins). A single absolutely
// positioned fill springs to that item's rect on the `fast` tier, travelling
// on a transform. A fresh pointer session re-keys the highlight so it fades in
// at `from ?? rect` instead of sliding over: it starts when the pointer,
// having entered or left the highlight dark over empty space, first moves it.
//
// Framework-neutral: rows register their elements; the controller measures,
// hit-tests, owns the highlight DOM and reports the active index. Bindings
// render rows and react to `onActiveChange`. Internal: the motion modules
// (`attachFluidHover`, the table, card group, nav menu and group) build on it.
//
// The highlight moves on the Web Animations API, no animation library: the
// `fast` spring is the tier's `linear()` curve and settle time (the CSS spring
// tokens, themed where the container sits), the fades the tier's tweens. An
// interrupted move starts from where the highlight is painted.

import { motion as motionTokens } from '../../styles/tokens.stylex'
import { applyLayerStyle, type LayerStyle } from './layer'
import { fluidSpring, prefersReducedMotion, resolveExit } from './springs'

export type ItemRect = {
	top: number
	height: number
	left: number
	width: number
}
export type FluidAxis = 'x' | 'y' | 'xy'

type PickNearestInput = {
	axis: FluidAxis
	point: { x: number; y: number }
	rects: readonly (ItemRect | undefined)[]
	containerRect: { left: number; top: number; width: number; height: number }
	scroll: { x: number; y: number }
	border: { x: number; y: number }
	layoutSize: { width: number; height: number }
	isDisabled?: (index: number) => boolean
	isHidden?: (index: number) => boolean
}

/**
 * The rule as one pure function (FF pickNearest, two Glaze invariants on top):
 * the item under the pointer wins, in both dimensions, whatever the axis (a
 * one-axis list laid out in columns or wrapped would otherwise light the last
 * item of the row); an item the pointer sits on but cannot take (disabled, an
 * inert member) lights nothing, where FF would light its nearest neighbour, a
 * highlight promising a click that cannot land there. Otherwise FF's rule: the
 * item containing the pointer along the axis, then the nearest center along the
 * axis (straight-line for `xy`); ties keep the first item, and among several
 * items containing the pointer along the axis the nearest in both dimensions
 * wins. An ancestor scale (a popup mid scale-in) is factored out per axis.
 * Hidden items are not there at all.
 */
function pickNearest({
	axis,
	point,
	rects,
	containerRect,
	scroll,
	border,
	layoutSize,
	isDisabled,
	isHidden,
}: PickNearestInput): number | null {
	const scaleX =
		layoutSize.width > 0 ? containerRect.width / layoutSize.width : 1
	const scaleY =
		layoutSize.height > 0 ? containerRect.height / layoutSize.height : 1
	const horizontal = axis === 'x'
	let under: number | null = null
	let underDisabled = false
	let along: number | null = null
	let alongDistance = Infinity
	let alongDisabled = false
	let closest: number | null = null
	let closestDistance = Infinity
	let closestTie = Infinity
	for (let index = 0; index < rects.length; index++) {
		const r = rects[index]
		if (!r || isHidden?.(index)) continue
		const left = containerRect.left + (border.x + r.left - scroll.x) * scaleX
		const top = containerRect.top + (border.y + r.top - scroll.y) * scaleY
		const width = r.width * scaleX
		const height = r.height * scaleY
		const inX = point.x >= left && point.x <= left + width
		const inY = point.y >= top && point.y <= top + height
		const disabled = isDisabled?.(index) ?? false
		if (inX && inY) {
			if (disabled) underDisabled = true
			else under = index
		}
		const straight = Math.hypot(
			point.x - (left + width / 2),
			point.y - (top + height / 2),
		)
		if (axis === 'xy') {
			if (!disabled && straight < closestDistance) {
				closestDistance = straight
				closest = index
			}
			continue
		}
		if (horizontal ? inX : inY) {
			if (disabled) alongDisabled = true
			else if (straight < alongDistance) {
				alongDistance = straight
				along = index
			}
		}
		if (disabled) continue
		const distance = horizontal
			? Math.abs(point.x - (left + width / 2))
			: Math.abs(point.y - (top + height / 2))
		if (
			distance < closestDistance ||
			(distance === closestDistance && straight < closestTie)
		) {
			closestDistance = distance
			closestTie = straight
			closest = index
		}
	}
	if (under !== null) return under
	if (underDisabled) return null
	if (along !== null) return along
	if (alongDisabled) return null
	return closest
}

// Rows in a list sit a hairline apart (2px). A pointer crossing that seam is
// still between two rows, not in empty space: the row it just left stays lit
// (the highlight glides on instead of fading out and back) and a click there
// goes to it (FF seamHold).
const SEAM = 4

function distanceToRect(r: DOMRect, point: { x: number; y: number }) {
	const dx = Math.max(r.left - point.x, 0, point.x - r.right)
	const dy = Math.max(r.top - point.y, 0, point.y - r.bottom)
	return Math.hypot(dx, dy)
}

const ACTIVE_ATTR = 'data-fluid-hover-active'
const ACTIVE_INDEX_ATTR = 'data-fluid-hover-active-index'

const ACTIVATOR_SELECTOR =
	"a[href], button, [role='menuitem'], [role='menuitemradio'], [role='menuitemcheckbox'], [role='option'], [role='radio'], [role='checkbox'], [role='tab'], [role='link'], [role='button']"
const CONTROL_SELECTOR =
	"input, textarea, select, button, a, summary, [contenteditable], [role='textbox'], [role='searchbox'], [role='button']"
// Frames a remeasure retries while registered items have no layout box yet.
const MEASUREMENT_ATTEMPTS = 3

/** Whether an element is laid out (not under `display: none`). */
const hasBox = (element: HTMLElement) =>
	element.offsetParent !== null ||
	element.offsetWidth > 0 ||
	element.offsetHeight > 0

type FluidHoverControllerOptions = {
	/** With `nearest`, which direction to resolve the nearest item along. */
	axis?: FluidAxis
	/**
	 * Whether empty space lights the nearest item. Off by default: only the item
	 * under the pointer lights, and the highlight fades out over empty space (a
	 * popup's padding, the unfilled end of a grid row, a label beside a control),
	 * gliding again from the next item it lands on. `true` lights the item
	 * nearest the pointer wherever it is in the container.
	 */
	nearest?: boolean
	/**
	 * A row in the layout that cannot take a click: never lit, and the pointer
	 * resting on it lights nothing (not its nearest neighbour).
	 */
	isItemDisabled?: (element: HTMLElement) => boolean
	/**
	 * A row the highlight never travels across (the selected tab): a move from
	 * one side of it to the other starts a fresh session, so the highlight fades
	 * in on the new row instead of gliding over the barrier.
	 */
	isItemBarrier?: (element: HTMLElement) => boolean
	/**
	 * When rows scroll under a pointer at rest, the highlight goes to the row now
	 * under it and glides there, as `:hover` does. Off by default: in a menu or a
	 * listbox the highlight is also where focus is, and moving one without the
	 * other would light a row that Enter does not pick. For lists whose highlight
	 * is hover only (a table's rows). Ignored on `(hover: none)`; a highlight
	 * set from outside (keyboard, focus) is left alone until the pointer moves.
	 */
	followScroll?: boolean
	/**
	 * A registered row that is not on screen (inside a collapsed sub-tree): the
	 * pick ignores it as if it were not registered.
	 */
	isItemHidden?: (element: HTMLElement) => boolean
	/**
	 * Route a click in a gap to the lit row. `false` keeps gaps inert. With
	 * `nearest` any gap routes (up to `maxDistance`); without it nothing is lit
	 * between rows except across the seam between the lit row and its
	 * neighbour (a few px), and only a click there is routed.
	 */
	gapClick?: boolean | { maxDistance?: number }
	/**
	 * The highlight element's look (radius, fill), `{ class, style }`; it is
	 * absolutely positioned.
	 */
	highlight: LayerStyle
	/** Where a fresh session fades in from (a menu's checked row). */
	from?: () => ItemRect | null
	/**
	 * `false` starts a fresh session opaque instead of fading in (FF
	 * FluidHoverHighlight `fadeIn`): for a `from` under a filled item (the
	 * calendar's range start), so the highlight reads as sliding out of it.
	 */
	fadeIn?: () => boolean
	/**
	 * Looks of extra layers that travel with the highlight on the same rect and
	 * spring (FF renders a second FluidHoverHighlight on one hover: the
	 * calendar's ring above filled days). Each is its own element, so its z-index
	 * can sit above the rows while the highlight stays under them.
	 */
	layers?: readonly LayerStyle[]
	/** Keep state but show nothing (a closed popup). */
	hidden?: () => boolean
	/**
	 * Called for every pointer move before the pick; return true to skip it (the
	 * callback owns the outcome, e.g. clearing the highlight over an open
	 * panel).
	 */
	skipPointer?: (event: MouseEvent) => boolean
	onActiveChange?: (index: number | null) => void
	/**
	 * Where the highlight lands when the pointer leaves, instead of nowhere (a
	 * command menu keeps the row its field points at). Decided in the leave
	 * itself, so the highlight never passes through "none".
	 */
	leaveActive?: () => number | null
	/** Published whenever the measured rects change (selected backgrounds). */
	onRectsChange?: (rects: readonly ItemRect[]) => void
	/**
	 * A measurement pass completed: `measured` is true again (overlays that wait
	 * for it).
	 */
	onMeasured?: () => void
	/**
	 * The rects stopped being trustworthy (a new pass is queued): overlays that
	 * wait for `measured` hide.
	 */
	onUnmeasured?: () => void
	/** Move the highlight with no travel (rows reflowed under it). */
	snap?: () => boolean
}

/** Where the highlight sits in the container: a translate and a size, px. */
type Box = { x: number; y: number; width: number; height: number }

type Highlight = {
	element: HTMLElement
	/** The highlight and its extra layers, animated as one. */
	elements: HTMLElement[]
	session: number
	/** The box it rests at (its inline style); a move in flight heads there. */
	target: Box
	/** The opacity it rests at (its inline style). */
	opacity: number
	/** The positional spring in flight, one per element (it runs on through an exit). */
	moves: Animation[]
	/** The opacity tween in flight, one per element (a fade in, or the exit). */
	fades: Animation[]
	/** Set while it fades out; cleared when the session comes back for it. */
	leaving: boolean
}

const boxFrame = (box: Box): Keyframe => ({
	transform: `translateX(${box.x}px) translateY(${box.y}px)`,
	width: `${box.width}px`,
	height: `${box.height}px`,
})
const sameBox = (a: Box, b: Box) =>
	a.x === b.x && a.y === b.y && a.width === b.width && a.height === b.height
const inFlight = (animations: readonly Animation[]) =>
	animations.some((animation) => animation.playState !== 'finished')
const cancel = (animations: readonly Animation[]) => {
	for (const animation of animations) animation.cancel()
}
/** A fade's tween: the opacity is not on the spring (framer's `opacity` tween). */
const FADE_IN = { duration: 80, easing: 'ease-out' } as const

const varName = (reference: string) =>
	/^var\((--[^),\s]+)/.exec(reference)?.[1] ?? ''
// An engine without `linear()` throws on it in `element.animate`.
const easings = new Map<string, boolean>()
const supportsEasing = (easing: string) => {
	let ok = easings.get(easing)
	if (ok === undefined) {
		ok =
			typeof CSS !== 'undefined' &&
			CSS.supports('transition-timing-function', easing)
		easings.set(easing, ok)
	}
	return ok
}
/**
 * The `fast` spring as a Web Animations timing, themed at `element`: the
 * tier's settle time (ms) and `linear()` curve, the values the CSS springs read
 * (`fastSpringDuration`, `fastSpringEasing`: generated from the spring by
 * `motionTokens()`, retuned with it by `motionTheme()`). Without them (no Glaze
 * stylesheet) or without `linear()`, the tier's duration on an ease-out.
 */
function fastSpringTiming(element: Element) {
	const style = getComputedStyle(element)
	const read = (reference: string) =>
		style.getPropertyValue(varName(reference)).trim()
	const duration = Number.parseFloat(read(motionTokens.fastSpringDuration))
	const easing = read(motionTokens.fastSpringEasing)
	return Number.isFinite(duration) && easing && supportsEasing(easing)
		? { duration, easing }
		: { duration: fluidSpring.fast.duration * 1000, easing: 'ease-out' }
}

/** The box an element is painted at, mid-move (its animated computed style). */
function paintedBox(element: HTMLElement, fallback: Box): Box {
	const style = getComputedStyle(element)
	let x = fallback.x
	let y = fallback.y
	if (style.transform && style.transform !== 'none') {
		const matrix = new DOMMatrixReadOnly(style.transform)
		x = matrix.m41
		y = matrix.m42
	}
	const width = Number.parseFloat(style.width)
	const height = Number.parseFloat(style.height)
	return {
		x,
		y,
		width: Number.isFinite(width) ? width : fallback.width,
		height: Number.isFinite(height) ? height : fallback.height,
	}
}

/**
 * @param container The rows' offset parent (`position: relative`); the
 *   highlight is inserted into it before the rows.
 * @param surface The element receiving pointer events (it may pad the
 *   container).
 */
export function createFluidHoverController(
	container: HTMLElement,
	surface: HTMLElement,
	options: FluidHoverControllerOptions,
) {
	const axis = options.axis ?? 'y'
	const nearest = options.nearest ?? false
	const gapMax =
		typeof options.gapClick === 'object'
			? (options.gapClick.maxDistance ?? Infinity)
			: Infinity
	// Rows by index. A binding may number rows by mount order and show two rows
	// under one index for a frame (every row reads 0 until the collection
	// settles), so an index holds every row registered under it, the latest
	// winning; releasing the winner hands the index back to the row it covered
	// instead of leaving the index empty.
	const slots = new Map<number, HTMLElement[]>()
	const items = {
		get: (index: number) => slots.get(index)?.at(-1),
		has: (index: number) => slots.has(index),
		/** The row that owns each index. */
		forEach: (visit: (element: HTMLElement, index: number) => void) =>
			slots.forEach((stack, index) => visit(stack.at(-1)!, index)),
		/** Every registered row, covered ones included. */
		all: () => [...slots.values()].flat(),
	}
	let rects: ItemRect[] = []
	let measured = false
	let active: number | null = null
	let session = 0
	// Set when the pointer enters; its first change of highlight starts the new
	// session, in the same update as the change itself.
	let sessionPending = false
	let pickFrame: number | null = null
	let measureFrame: number | null = null
	let highlight: Highlight | null = null
	const exiting = new Set<Highlight>()

	// Where the pointer last moved inside the surface, while the highlight is
	// the pointer's (followScroll).
	let point: { x: number; y: number } | null = null
	// Whether the pointer is over the surface (a blur must not clear its pick).
	let inside = false

	const setActive = (next: number | null) => {
		if (next === active) return
		if (active !== null) items.get(active)?.removeAttribute(ACTIVE_ATTR)
		active = next
		if (active === null) container.removeAttribute(ACTIVE_INDEX_ATTR)
		else {
			container.setAttribute(ACTIVE_INDEX_ATTR, String(active))
			items.get(active)?.setAttribute(ACTIVE_ATTR, '')
		}
		options.onActiveChange?.(active)
		render()
	}

	const runMeasurement = () => {
		const next: ItemRect[] = []
		let complete = true
		items.forEach((element, index) => {
			// One row without a box fails the pass: the rest are not read.
			if (!complete) return
			if (!hasBox(element)) {
				complete = false
				return
			}
			// offset* is transform-proof (a popup mid scale-in).
			let top = element.offsetTop
			let left = element.offsetLeft
			let ancestor = element.offsetParent as HTMLElement | null
			while (
				ancestor &&
				ancestor !== container &&
				container.contains(ancestor)
			) {
				top += ancestor.offsetTop + ancestor.clientTop
				left += ancestor.offsetLeft + ancestor.clientLeft
				ancestor = ancestor.offsetParent as HTMLElement | null
			}
			next[index] = {
				top,
				left,
				height: element.offsetHeight,
				width: element.offsetWidth,
			}
		})
		if (!complete) return false
		const changed =
			next.length !== rects.length ||
			next.some((r, i) => {
				const p = rects[i]
				return (
					!p ||
					!r ||
					p.top !== r.top ||
					p.left !== r.left ||
					p.width !== r.width ||
					p.height !== r.height
				)
			})
		if (changed) {
			rects = next
			options.onRectsChange?.(rects)
		}
		return true
	}
	const schedule = (attempts: number) => {
		if (measureFrame !== null) cancelAnimationFrame(measureFrame)
		measureFrame = requestAnimationFrame(() => {
			measureFrame = null
			if (runMeasurement()) {
				measured = true
				render()
				options.onMeasured?.()
			} else if (attempts > 1 && hasBox(container)) schedule(attempts - 1)
			// A container with no box (a bar under `display: none`, a closed
			// panel kept mounted) is not retried frame after frame: its rows get a
			// box with it, and the observers below report that size, which
			// queues the pass. The pointer entering queues it too.
		})
	}
	/**
	 * Rects may be stale (a popup kept its rows while hidden): hide until
	 * re-read.
	 */
	const remeasure = () => {
		measured = false
		render()
		options.onUnmeasured?.()
		schedule(MEASUREMENT_ATTEMPTS)
	}

	// A size change while a pass is already queued needs nothing more: the
	// queued pass reads the layout when it runs. (Re-queueing would push a
	// popup's first measurement a frame back whenever its rows are unhidden by
	// the same commit that queued it.)
	const onResize = () => {
		if (measureFrame === null) schedule(MEASUREMENT_ATTEMPTS)
	}
	const itemObserver = new ResizeObserver(onResize)
	const containerObserver = new ResizeObserver(onResize)
	containerObserver.observe(container)

	const register = (index: number, element: HTMLElement) => {
		const stack = slots.get(index) ?? []
		stack.push(element)
		slots.set(index, stack)
		itemObserver.observe(element)
		if (index === active) {
			stack.at(-2)?.removeAttribute(ACTIVE_ATTR)
			element.setAttribute(ACTIVE_ATTR, '')
		}
		remeasure()
		return () => {
			const held = slots.get(index)
			const at = held?.indexOf(element) ?? -1
			if (!held || at === -1) return
			itemObserver.unobserve(element)
			element.removeAttribute(ACTIVE_ATTR)
			held.splice(at, 1)
			if (!held.length) slots.delete(index)
			if (index === active) items.get(index)?.setAttribute(ACTIVE_ATTR, '')
			remeasure()
		}
	}

	// --- highlight DOM -----------------------------------------------------
	const toTarget = (rect: ItemRect): Box => ({
		x: rect.left,
		y: rect.top,
		width: rect.width,
		height: rect.height,
	})
	const place = (element: HTMLElement, box: Box) => {
		element.style.transform = `translateX(${box.x}px) translateY(${box.y}px)`
		element.style.width = `${box.width}px`
		element.style.height = `${box.height}px`
	}
	/**
	 * Springs `entry` to `to` from `from`, else from where it is painted (an
	 * interrupted move goes on from mid-flight). The inline style holds the end,
	 * so a finished or cancelled move leaves it there. Reduced motion and `snap`
	 * jump.
	 */
	const move = (entry: Highlight, to: Box, from?: Box) => {
		const start =
			from ??
			(inFlight(entry.moves)
				? paintedBox(entry.element, entry.target)
				: entry.target)
		cancel(entry.moves)
		entry.moves = []
		entry.target = to
		for (const element of entry.elements) place(element, to)
		if (sameBox(start, to) || prefersReducedMotion() || options.snap?.()) return
		const timing = fastSpringTiming(container)
		const keyframes = [boxFrame(start), boxFrame(to)]
		entry.moves = entry.elements.map((element) =>
			element.animate(keyframes, timing),
		)
	}
	/** Tweens `entry`'s opacity to `to`, from where it is painted. */
	const fade = (
		entry: Highlight,
		to: number,
		timing: { duration: number; easing: string },
	) => {
		const from = inFlight(entry.fades)
			? Number(getComputedStyle(entry.element).opacity)
			: entry.opacity
		cancel(entry.fades)
		entry.fades = []
		entry.opacity = to
		for (const element of entry.elements) element.style.opacity = String(to)
		if (from === to) return
		const keyframes = [{ opacity: from }, { opacity: to }]
		entry.fades = entry.elements.map((element) =>
			element.animate(keyframes, timing),
		)
	}
	const drop = (entry: Highlight) => {
		cancel(entry.moves)
		cancel(entry.fades)
		for (const element of entry.elements) element.remove()
	}
	// Only the opacity leaves, as in framer's `exit`: a move in flight runs on.
	const exit = (entry: Highlight) => {
		exiting.add(entry)
		entry.leaving = true
		fade(entry, 0, {
			duration: resolveExit(container, 'fast').duration * 1000,
			easing: 'ease-out',
		})
		const leaving = entry.fades[0]
		const done = () => {
			// A session that came back before the fade ended re-adopted it.
			if (!entry.leaving || entry.fades[0] !== leaving) return
			if (exiting.delete(entry)) drop(entry)
		}
		if (leaving) leaving.finished.then(done, () => {})
		else done()
	}
	function render() {
		const rect =
			!options.hidden?.() && measured && active !== null
				? (rects[active] ?? null)
				: null
		if (!rect) {
			if (highlight) exit(highlight)
			highlight = null
			return
		}
		if (highlight && highlight.session !== session) {
			exit(highlight)
			highlight = null
		}
		const target = toTarget(rect)
		if (!highlight) {
			// FF keys the highlight by session in an AnimatePresence: the same
			// session returning mid-exit re-adopts the fading element, which then
			// animates back in from where it is.
			const revived = [...exiting].find((entry) => entry.session === session)
			if (revived) {
				exiting.delete(revived)
				revived.leaving = false
				highlight = revived
				fade(revived, 1, FADE_IN)
				move(revived, target)
				return
			}
			const layer = (look: LayerStyle, slot: string) => {
				const element = document.createElement('div')
				applyLayerStyle(element, look)
				element.setAttribute('data-slot', slot)
				element.setAttribute('aria-hidden', 'true')
				element.setAttribute('data-fluid-layer', '')
				return element
			}
			const element = layer(options.highlight, 'fluid-hover-highlight')
			const elements = [
				element,
				...(options.layers ?? []).map((look) =>
					layer(look, 'fluid-hover-layer'),
				),
			]
			const start = toTarget(options.from?.() ?? rect)
			const opacity = options.fadeIn?.() === false ? 1 : 0
			// Before the rows (and after selection layers), like FF's markup.
			const anchor = container.querySelector(
				':scope > :not([data-fluid-layer])',
			)
			for (const each of elements) {
				container.insertBefore(each, anchor)
				// FF's `initial` is painted with the mount: the element is invisible
				// (or opaque, without `fadeIn`) and already at its start rect before
				// the first frame of the spring.
				each.style.opacity = String(opacity)
				place(each, start)
			}
			highlight = {
				element,
				elements,
				session,
				target: start,
				opacity,
				moves: [],
				fades: [],
				leaving: false,
			}
			// initial → animate: explicit keyframes from FF's `initial`.
			move(highlight, target, start)
			fade(highlight, 1, FADE_IN)
			return
		}
		if (!sameBox(highlight.target, target)) move(highlight, target)
	}

	// --- pointer -----------------------------------------------------------
	const test = (predicate?: (element: HTMLElement) => boolean) =>
		predicate
			? (index: number) => {
					const element = items.get(index)
					return !!element && predicate(element)
				}
			: undefined
	// The lit row, when the point sits in the seam between it and another row:
	// within SEAM of both, inside neither.
	const seamHold = (at: { x: number; y: number }): number | null => {
		if (active === null) return null
		const activeEl = items.get(active)
		if (!activeEl || options.isItemDisabled?.(activeEl)) return null
		const d = distanceToRect(activeEl.getBoundingClientRect(), at)
		if (d === 0 || d > SEAM) return null
		let held: number | null = null
		items.forEach((element, index) => {
			if (held !== null || index === active) return
			if (element.contains(activeEl) || activeEl.contains(element)) return
			if (options.isItemDisabled?.(element) || options.isItemHidden?.(element))
				return
			const gap = distanceToRect(element.getBoundingClientRect(), at)
			if (gap > 0 && gap <= SEAM) held = active
		})
		return held
	}
	// The row holding the pointer, or none. Rows can nest (a sidebar row's
	// sub-rows sit inside it): the innermost one holding the pointer wins. In
	// the seam between the lit row and its neighbour (or in a parent row around
	// sub-rows a seam apart) the lit row holds.
	const pickUnder = (
		target: Node | null,
		at: { x: number; y: number },
	): number | null => {
		let next: number | null = null
		let hit: HTMLElement | null = null
		if (target)
			items.forEach((element, index) => {
				if (!element.contains(target)) return
				if (
					options.isItemDisabled?.(element) ||
					options.isItemHidden?.(element)
				)
					return
				if (!hit || hit.contains(element)) {
					hit = element
					next = index
				}
			})
		const held = seamHold(at)
		if (held !== null && held !== next) {
			const heldEl = items.get(held)
			const under = hit as HTMLElement | null
			if (!under || (heldEl && under.contains(heldEl))) return held
		}
		return next
	}
	const itemAt = (at: { x: number; y: number }, target?: Node | null) =>
		!nearest
			? pickUnder(target ?? document.elementFromPoint(at.x, at.y), at)
			: pickNearest({
					axis,
					point: at,
					rects,
					containerRect: container.getBoundingClientRect(),
					scroll: { x: container.scrollLeft, y: container.scrollTop },
					border: { x: container.clientLeft, y: container.clientTop },
					layoutSize: {
						width: container.offsetWidth,
						height: container.offsetHeight,
					},
					isDisabled: test(options.isItemDisabled),
					isHidden: test(options.isItemHidden),
				})
	// Whether moving the highlight from `from` to `to` crosses a barrier row.
	const crossesBarrier = (from: number | null, to: number | null) => {
		if (!options.isItemBarrier || from === null || to === null) return false
		const lo = Math.min(from, to)
		const hi = Math.max(from, to)
		let crossed = false
		items.forEach((element, index) => {
			if (index > lo && index < hi && options.isItemBarrier!(element))
				crossed = true
		})
		return crossed
	}
	const pickAt = (at: { x: number; y: number }, target?: Node | null) => {
		if (pickFrame !== null) cancelAnimationFrame(pickFrame)
		pickFrame = requestAnimationFrame(() => {
			pickFrame = null
			const next = itemAt(at, target)
			if ((sessionPending && next !== active) || crossesBarrier(active, next)) {
				sessionPending = false
				session += 1
			} else if (next !== null && next === active) {
				// Entered onto the row already lit (by the keyboard, or a list that
				// lights its first row on open): the pointer takes that highlight
				// over, and leaving the row glides it on.
				sessionPending = false
			}
			// Empty space put the highlight out: the next item lit fades it in
			// there, as on entering, instead of sliding from the last one.
			if (next === null) sessionPending = true
			setActive(next)
		})
	}
	// Rows scrolled under a pointer at rest (followScroll): the highlight goes
	// to the row now under it.
	let followFrame: number | null = null
	const follow = () => {
		followFrame = null
		if (!point) return
		const target = document.elementFromPoint(point.x, point.y)
		// Something else is over the surface there (a popup opened from a row):
		// the pointer is its business.
		if (!target || !surface.contains(target)) return
		const next = itemAt(point, target)
		if (next === active) return
		if ((sessionPending && next !== null) || crossesBarrier(active, next)) {
			sessionPending = false
			session += 1
		}
		if (next === null) sessionPending = true
		setActive(next)
	}
	const onScroll = () => {
		// A touch screen has no pointer at rest: the last tap's point would drag
		// the highlight across whatever scrolls under it.
		if (
			!point ||
			followFrame !== null ||
			window.matchMedia('(hover: none)').matches
		)
			return
		followFrame = requestAnimationFrame(follow)
	}
	if (options.followScroll)
		window.addEventListener('scroll', onScroll, {
			capture: true,
			passive: true,
		})
	const onMove = (event: MouseEvent) => {
		if (options.skipPointer?.(event)) return
		point = { x: event.clientX, y: event.clientY }
		pickAt({ x: event.clientX, y: event.clientY }, event.target as Node)
	}
	const onEnter = () => {
		inside = true
		sessionPending = true
		if (!measured && measureFrame === null) schedule(MEASUREMENT_ATTEMPTS)
	}
	const onLeave = () => {
		inside = false
		point = null
		if (pickFrame !== null) cancelAnimationFrame(pickFrame)
		pickFrame = null
		setActive(options.leaveActive?.() ?? null)
	}
	// What is lit is what a click hits: a click in a gap activates the lit row.
	const onClick = (event: MouseEvent) => {
		const target = event.target as Node | null
		if (!target || options.gapClick === false) return
		for (const element of items.all()) if (element.contains(target)) return
		if (!target.isConnected) return
		if ((target as Element).closest?.(CONTROL_SELECTOR)) return
		// Without nearest nothing is lit between rows, except across the seam
		// where the row just left holds. The highlight updates a frame late, so
		// one still lit from further away must not take a click in a wider gap.
		const index = nearest
			? active
			: seamHold({ x: event.clientX, y: event.clientY })
		if (index === null) return
		const element = items.get(index)
		if (
			!element ||
			options.isItemDisabled?.(element) ||
			options.isItemHidden?.(element)
		)
			return
		if (gapMax !== Infinity) {
			const r = element.getBoundingClientRect()
			const dx = Math.max(r.left - event.clientX, 0, event.clientX - r.right)
			const dy = Math.max(r.top - event.clientY, 0, event.clientY - r.bottom)
			if (Math.hypot(dx, dy) > gapMax) return
		}
		const activator = element.matches(ACTIVATOR_SELECTOR)
			? element
			: (element.querySelector<HTMLElement>(ACTIVATOR_SELECTOR) ?? element)
		activator.click()
	}
	surface.addEventListener('mousemove', onMove)
	surface.addEventListener('mouseenter', onEnter)
	surface.addEventListener('mouseleave', onLeave)
	surface.addEventListener('click', onClick)

	return {
		register,
		remeasure,
		/** Re-read rects synchronously (layout moving under a visible overlay). */
		measure: () => {
			// The highlight follows rows that moved under it, frame by frame.
			if (runMeasurement()) render()
		},
		/**
		 * Light the row nearest a pointer that rests where the rows appeared: the
		 * browser reports `:hover` there but no move event. A fresh pointer
		 * session, as the pointer entering.
		 */
		pointAt(at: { x: number; y: number }) {
			sessionPending = true
			point = at
			pickAt(at)
		},
		/**
		 * Keyboard/focus-driven highlight: no longer the pointer's, so a scroll
		 * that follows (the focused row brought into view) does not hand it back
		 * to the row under a pointer at rest.
		 */
		setActive(next: number | null) {
			point = null
			setActive(next)
		},
		/**
		 * A behavior layer moves the highlight on the pointer's behalf (Zag's hover
		 * highlight, which lands before the pick below): the pointer's first change
		 * since it entered starts the new session, as in a pick.
		 */
		claimSession(next: number | null) {
			if (sessionPending && next !== active) {
				sessionPending = false
				session += 1
			}
		},
		/**
		 * The lit row is gone: nothing stays lit until the pointer picks again.
		 * Decided after a batch of (un)registrations, so a row that only moved to
		 * another index hands the highlight to the row now under it (FF
		 * registerItem).
		 */
		prune() {
			if (active !== null && !items.has(active)) setActive(null)
		},
		/** Drop the highlight (and any fading one) at once, unfaded. */
		reset() {
			if (highlight) drop(highlight)
			highlight = null
			for (const entry of exiting) drop(entry)
			exiting.clear()
		},
		/** Re-evaluate `hidden` / `from` after the binding's state changed. */
		update: render,
		get active() {
			return active
		},
		/** Whether the pointer is over the surface. */
		get pointerInside() {
			return inside
		},
		get rects() {
			return rects as readonly ItemRect[]
		},
		get measured() {
			return measured
		},
		destroy() {
			if (pickFrame !== null) cancelAnimationFrame(pickFrame)
			if (followFrame !== null) cancelAnimationFrame(followFrame)
			window.removeEventListener('scroll', onScroll, { capture: true })
			if (measureFrame !== null) cancelAnimationFrame(measureFrame)
			itemObserver.disconnect()
			containerObserver.disconnect()
			surface.removeEventListener('mousemove', onMove)
			surface.removeEventListener('mouseenter', onEnter)
			surface.removeEventListener('mouseleave', onLeave)
			surface.removeEventListener('click', onClick)
			if (highlight) drop(highlight)
			highlight = null
			for (const entry of exiting) drop(entry)
			exiting.clear()
		},
	}
}

export type FluidHoverController = ReturnType<typeof createFluidHoverController>
