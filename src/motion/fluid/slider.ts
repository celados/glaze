// Fluid Functionalism Slider pointer feedback (FF registry/radix/slider.tsx)
// that CSS cannot do, because CSS cannot read where the pointer is or how a
// press began:
//
// - The hover preview and value: where along the track a mouse is, as the value
//   a press there would land on (snapped to the step or the value list), drawn
//   as a band from the nearest thumb and a bubble with that value. Where the
//   steps sit at least `STEP_GLIDE_MIN_GAP` apart on average, the bubble glides
//   from step to step and, with no room above, keeps below the track.
// - A press on the track springs the thumb to the point and then follows the
//   drag; a drag of the thumb itself follows at once. UI SDK marks both with
//   `data-dragging`, so a press on the track marks the root
//   `data-track-press` until the spring has had its time; the styles keep the
//   travel transition on under it (src/styles/slider.stylex.ts).
//
// Everything else (the value, keys, presses, drags, positions) is UI SDK's.
// Framework-neutral: `createSliderPointer()` returns handlers the binding
// spreads on Glaze's elements; each reads `event.defaultPrevented`, so an app
// handler that cancels the event stops it too. It writes only Glaze's own
// preview and bubble elements and the root's hover and press flags, and reads only
// attributes the DOM contract lists (docs/ui-sdk-migration/dom-contract.md#slider).

export type SliderPointerOptions = {
	look: () => 'track' | 'pips' | 'scrubber'
	min: () => number
	max: () => number
	step: () => number
	/** The non-uniform value list, sorted, or null. */
	list: () => readonly number[] | null
	/** The current value, one number per thumb (UI SDK's, through its controller). */
	values: () => number[]
	format: (value: number) => string
	/** `tooltip` bubbles ride the thumbs: no hover bubble then. */
	thumbTips: () => boolean
	/** The UI SDK root. */
	root: () => HTMLElement | undefined
	/** What the pointer is measured against: the control (`track`) or the row. */
	surface: () => HTMLElement | undefined
	preview: () => HTMLElement | undefined
	tip: () => HTMLElement | undefined
	tipText: () => HTMLElement | undefined
}

/**
 * Steps closer than this on average, in layout px, keep the bubble that follows
 * the pointer: a glide between them would trail a moving pointer (FF's
 * `STEP_GLIDE_MIN_GAP`). An average, so a value list with one close pair still
 * glides.
 */
export const STEP_GLIDE_MIN_GAP = 16

/**
 * The index of the list entry nearest `value` (the list sorted ascending); a
 * tie goes to the lower. Binary search: a list may hold thousands of entries.
 */
export function nearestIndex(value: number, list: readonly number[]) {
	let low = 0
	let high = list.length - 1
	if (high < 0) return 0
	if (value <= list[0]!) return 0
	if (value >= list[high]!) return high
	while (high - low > 1) {
		const mid = (low + high) >> 1
		if (list[mid]! <= value) low = mid
		else high = mid
	}
	return value - list[low]! <= list[high]! - value ? low : high
}

/** A raw value snapped to the list, or to the step grid within the bounds. */
export function snapValue(
	raw: number,
	min: number,
	max: number,
	step: number,
	list: readonly number[] | null,
) {
	const clamped = Math.max(min, Math.min(max, raw))
	if (list) return list[nearestIndex(clamped, list)]!
	const steps = Math.round((clamped - min) / step)
	// Rounded to the step's decimals, so 0.1 steps read 0.3, not 0.30000000000000004.
	const decimals = (String(step).split('.')[1] ?? '').length
	return Math.min(max, Number((min + steps * step).toFixed(decimals)))
}

const isRtl = (element: Element) =>
	getComputedStyle(element).direction === 'rtl'

const inert = (root: HTMLElement) =>
	root.hasAttribute('data-disabled') ||
	root.hasAttribute('data-readonly') ||
	root.hasAttribute('data-dragging') ||
	root.getAttribute('data-orientation') === 'vertical'

const longestTransitionMs = (element: Element) => {
	const style = getComputedStyle(element)
	const durations = style.transitionDuration.split(',')
	const delays = style.transitionDelay.split(',')
	return Math.max(
		0,
		...durations.map(
			(d, i) =>
				(Number.parseFloat(d) + Number.parseFloat(delays[i] ?? '0')) * 1000,
		),
	)
}

/**
 * What a hover session measures once (the first move over the slider): the
 * surface's box and direction, the pill's corner, the row's padding box and the
 * bubble's container. Every later move only writes; a scroll or a resize, the
 * pointer leaving or a press start a new session.
 */
type Frame = {
	left: number
	/** Layout px per CSS px of the box (an ancestor's scale). */
	scale: number
	width: number
	rtl: boolean
	/** The band's rounded end: the pill's own corner. */
	cap: string
	/** The row's padding box (`pips`, `scrubber`). */
	rowWidth: number
	rowBorder: number
	/** The bubble's containing block, for its physical `left`. */
	span: number
	/**
	 * Whether the bubble's place above the track (its `top`, read unflipped)
	 * would put it past the viewport's top edge: the gliding bubble then sits
	 * below the track.
	 */
	noRoomAbove: boolean
}

/**
 * The slider's pointer feedback as handlers: `onPointerMove`, `onPointerLeave`,
 * `onPointerUp` and `onPointerCancel` go on the hover surface (the `track`
 * look's area, or the row's `SliderControl`), `onPointerDown` on UI SDK's
 * `SliderControl`, before UI SDK's own handler. Call `dispose()` when the
 * slider unmounts.
 *
 * Requires (the elements come in through the options' accessors, so a hidden or
 * missing one is skipped): `root`, UI SDK's slider (`[data-slot="slider"]`)
 * holding its thumbs (`[data-slot="slider-thumb"]`); `surface`, what the
 * pointer is measured against; `preview`, the band inside the visible pill or
 * row (its parent's corner rounds the band's end); `tip`, the hover bubble's
 * box, whose first child takes `data-shown` and whose `offsetParent` is the
 * span it moves across; `tipText`, the bubble's text. `stylex/slider`'s `area`,
 * `control`, `rail`, `preview`, `tip`, `tipInner` and `bubble` parts are that
 * structure. Nothing runs while the root has `data-disabled`, `data-readonly`,
 * `data-dragging` or `data-orientation="vertical"` (no hover preview there),
 * for a touch or a pressed pointer, or after an earlier handler called
 * `preventDefault()`.
 *
 * Writes: the preview's inline `inset-inline-start`, `width` and corner radii
 * and its `data-shown`; the tip's inline `left`, its `data-glide` (a shown
 * bubble moving between steps at least `STEP_GLIDE_MIN_GAP` apart) and
 * `data-flip` (that bubble below the track, no room above; on its first child
 * too), its first child's `data-shown` and `tipText`'s text; the root's
 * `data-mouse-hover` while a mouse is over the surface and
 * `data-track-press` from a press on the track
 * (not on a thumb) until the thumb's own transition has had its time, which
 * keeps the travel transition on while UI SDK reports `data-dragging`. The
 * value, keys, presses and drags stay UI SDK's. Reads `data-disabled`,
 * `data-readonly`, `data-dragging`, `data-orientation` and the computed
 * `direction` and transition times.
 */
export function createSliderPointer(options: SliderPointerOptions) {
	let pressTimer: ReturnType<typeof setTimeout> | undefined
	let frame: Frame | null = null

	const invalidate = () => {
		if (!frame) return
		frame = null
		window.removeEventListener('scroll', invalidate, true)
		window.removeEventListener('resize', invalidate)
	}

	/** Every read a move needs, in one pass before any write. */
	const measure = (surface: HTMLElement, band: HTMLElement): Frame | null => {
		const rect = surface.getBoundingClientRect()
		const width = surface.offsetWidth
		if (width <= 0 || rect.width <= 0) return null
		const pill = band.parentElement as HTMLElement | null
		const tip = options.tip()
		const container = tip?.offsetParent as HTMLElement | null | undefined
		// Read where the bubble sits unflipped; the move that follows sets the
		// flip again in the same task, before any paint.
		tip?.removeAttribute('data-flip')
		tip?.firstElementChild?.removeAttribute('data-flip')
		const above = tip ? Number.parseFloat(getComputedStyle(tip).top) || 0 : 0
		const top = container?.getBoundingClientRect().top ?? rect.top
		const next: Frame = {
			left: rect.left,
			scale: rect.width / width,
			width,
			rtl: isRtl(surface),
			cap:
				pill &&
				Number.parseFloat(getComputedStyle(pill).borderTopLeftRadius) === 0
					? '0px'
					: '9999px',
			rowWidth: pill?.clientWidth ?? 0,
			rowBorder: pill ? (pill.offsetWidth - pill.clientWidth) / 2 : 0,
			span: container?.clientWidth ?? width,
			noRoomAbove: top + above * (rect.width / width) < 0,
		}
		window.addEventListener('scroll', invalidate, {
			capture: true,
			passive: true,
		})
		window.addEventListener('resize', invalidate, { passive: true })
		return next
	}

	const fraction = (value: number) => {
		const min = options.min()
		const max = options.max()
		return max === min ? 0 : (value - min) / (max - min)
	}

	const hide = () => {
		options.preview()?.removeAttribute('data-shown')
		options.tip()?.firstElementChild?.removeAttribute('data-shown')
	}

	/**
	 * The average distance between two steps, in layout px, over `usable` px of
	 * travel (the `track` look's knob centers, the row's padding box).
	 */
	const stepGap = (usable: number) => {
		const list = options.list()
		const span = options.max() - options.min()
		const gaps = list ? list.length - 1 : span / options.step()
		return gaps > 0 && span > 0 ? usable / gaps : 0
	}

	const endPress = () => {
		if (pressTimer) clearTimeout(pressTimer)
		pressTimer = undefined
		options.root()?.removeAttribute('data-track-press')
	}

	/** Places Glaze's preview band and value bubble (FF's `computeHoverPreview`). */
	const preview = (event: PointerEvent) => {
		const root = options.root()
		const surface = options.surface()
		const band = options.preview()
		if (!root || !surface || !band || inert(root)) return hide()
		frame ??= measure(surface, band)
		if (!frame) return
		// The pointer's place from the surface's logical start, in layout px, so
		// the math holds under an ancestor's scale.
		const x = (event.clientX - frame.left) / frame.scale
		const point = {
			x: frame.rtl ? frame.width - x : x,
			width: frame.width,
			rtl: frame.rtl,
		}
		const min = options.min()
		const max = options.max()
		const step = options.step()
		const list = options.list()
		const values = options.values()
		let left: number
		let width: number
		let tipX: number
		let snapped: number
		let gap: number
		if (options.look() === 'track') {
			// The knobs' centers travel from 10px to `width - 10px` of the control.
			const usable = point.width - 20
			gap = stepGap(usable)
			const at = Math.max(0, Math.min(usable, point.x - 10))
			const raw = usable > 0 ? (at / usable) * (max - min) + min : min
			snapped = snapValue(raw, min, max, step, list)
			tipX = 10 + fraction(snapped) * usable
			const centers = values.map((value) => 10 + fraction(value) * usable)
			const nearest = centers.reduce((best, c) =>
				Math.abs(tipX - c) < Math.abs(tipX - best) ? c : best,
			)
			// At the extremes the band runs to the pill's edge, leaving no gap.
			const edge = snapped === min ? 0 : snapped === max ? point.width : tipX
			// The band sits in the pill, 1px in from the control.
			left = Math.min(nearest, edge) - 1
			width = Math.abs(edge - nearest)
			const cap = frame.cap
			const towardEnd = tipX > Math.min(nearest, edge)
			band.style.borderStartStartRadius = towardEnd ? '0' : cap
			band.style.borderEndStartRadius = towardEnd ? '0' : cap
			band.style.borderStartEndRadius = towardEnd ? cap : '0'
			band.style.borderEndEndRadius = towardEnd ? cap : '0'
		} else {
			// The row: its padding box, as FF measures it.
			const w = frame.rowWidth
			const border = frame.rowBorder
			gap = stepGap(w)
			const at = Math.max(0, Math.min(w, point.x - border))
			const value = values[0] ?? min
			const pips = options.look() === 'pips'
			if (pips) {
				const count = Math.round((max - min) / step) + 1
				if (count <= 1) return
				const index = Math.max(
					0,
					Math.min(count - 1, Math.round((at / w) * (count - 1))),
				)
				snapped = snapValue(min + index * step, min, max, step, null)
			} else
				snapped = snapValue(min + (at / w) * (max - min), min, max, step, null)
			// Measure both ends of the band at the fill edge. The bubble sits
			// over the line, relative to the control outside the row's border.
			const fillEdge = (v: number) =>
				pips && v !== min ? 20 + fraction(v) * (w - 20) : fraction(v) * w
			const handle = fillEdge(value)
			const edge = fillEdge(snapped)
			tipX = pips
				? border + 12 + fraction(snapped) * (w - 24)
				: fraction(snapped) * w
			left = Math.min(handle, edge)
			width = Math.abs(edge - handle)
		}
		band.style.insetInlineStart = `${left}px`
		band.style.width = `${width}px`
		band.setAttribute('data-shown', '')
		const tip = options.tip()
		const text = options.tipText()
		if (!tip || !text) return
		if (options.thumbTips())
			return tip.firstElementChild?.removeAttribute('data-shown')
		const inner = tip.firstElementChild
		const glide = gap >= STEP_GLIDE_MIN_GAP
		// A bubble already up glides to the new step; one coming in starts there.
		tip.toggleAttribute(
			'data-glide',
			glide && inner?.hasAttribute('data-shown') === true,
		)
		const flip = glide && frame.noRoomAbove
		tip.toggleAttribute('data-flip', flip)
		inner?.toggleAttribute('data-flip', flip)
		const label = options.format(snapped)
		if (text.textContent !== label) text.textContent = label
		// The bubble is centered on its x with `translate: -50%`: a physical left.
		const span = frame.span
		tip.style.left = `${point.rtl ? span - tipX : tipX}px`
		inner?.setAttribute('data-shown', '')
	}

	const leave = () => {
		options.root()?.removeAttribute('data-mouse-hover')
		invalidate()
		hide()
	}

	return {
		onPointerMove(event: PointerEvent) {
			if (event.pointerType !== 'mouse') return
			// Chromium can synthesize a mouse pointerenter after a pen hover.
			// Only a mouse move starts hover, including for the thumb bubbles.
			options.root()?.toggleAttribute('data-mouse-hover', true)
			if (event.buttons !== 0) return hide()
			preview(event)
		},
		onPointerLeave: leave,
		onPointerUp: hide,
		onPointerCancel: leave,
		/** On UI SDK's control, before UI SDK's own handler. */
		onPointerDown(event: PointerEvent) {
			invalidate()
			hide()
			const root = options.root()
			if (event.pointerType !== 'mouse')
				root?.removeAttribute('data-mouse-hover')
			if (!root || event.defaultPrevented) return
			if (event.pointerType === 'mouse' && event.button !== 0) return
			if (
				root.hasAttribute('data-disabled') ||
				root.hasAttribute('data-readonly')
			)
				return
			// A press on a thumb drags it from where it is: no spring.
			const target = event.target as Element
			if (target.closest('[data-slot="slider-thumb"]')) return
			const thumb = root.querySelector('[data-slot="slider-thumb"]')
			if (!thumb) return
			endPress()
			root.setAttribute('data-track-press', '')
			// The spring has its time (the thumb's own transition), then the drag
			// that follows it tracks the pointer.
			pressTimer = setTimeout(endPress, longestTransitionMs(thumb))
		},
		/** Stops a pending press spring window and the hover session (unmount). */
		dispose() {
			endPress()
			invalidate()
		},
	}
}
