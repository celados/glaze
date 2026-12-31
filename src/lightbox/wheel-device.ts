// Which device a wheel event comes from. The two feel different in the hand: a
// trackpad moves on two axes and drags the photo, a mouse wheel turns one way or
// the other and pages (wheel-paging.ts).

/**
 * Wheel silence that ends a stream: in-gesture and momentum events arrive a
 * frame apart (~8–33ms, 30Hz included); fingers lifting and landing again take
 * longer.
 */
export const WHEEL_STREAM_GAP = 50

/** `wheelDelta` of one mouse-wheel notch, in every engine that reports notches. */
const NOTCH_WHEEL_DELTA = 120
/** `wheelDelta` per pixel for continuous input (trackpads). */
const CONTINUOUS_WHEEL_DELTA_PER_PX = 3
/** Pixels per line in Chromium and WebKit on macOS. */
const MAC_PX_PER_LINE = 40
/** macOS reports a notched wheel's line delta as a 16.16 fixed-point number. */
const MAC_LINE_FRACTION = 65536

/**
 * Whether a wheel event comes from a notched mouse wheel rather than a
 * trackpad. `deltaMode` alone does not tell: only Firefox reports a mouse wheel
 * in lines, Chromium and WebKit report pixels for both.
 *
 * - Chromium: `wheelDelta` counts whole notches (120 each) while the delta is
 *   the scroll distance, so the two lose the fixed ratio a trackpad keeps.
 * - WebKit: the delta is an accelerated fraction of a line (`4.000244140625`),
 *   where a trackpad reports whole pixels.
 *
 * A mouse that scrolls continuously (Magic Mouse, smooth-scrolling drivers)
 * sends what a trackpad sends and reads as one.
 */
function isMouseWheel(event: WheelEvent): boolean {
	// Before any delta: Firefox reports pixels to a page that reads those first.
	if (event.deltaMode !== 0) return true
	const vertical = Math.abs(event.deltaY) >= Math.abs(event.deltaX)
	const delta = Math.abs(vertical ? event.deltaY : event.deltaX)
	// Not in lib.dom: deprecated, but shipped by every engine.
	const legacy = event as WheelEvent & {
		wheelDeltaX?: number
		wheelDeltaY?: number
	}
	const wheelDelta = Math.abs(
		(vertical ? legacy.wheelDeltaY : legacy.wheelDeltaX) ?? 0,
	)
	const continuousRatio =
		Math.abs(wheelDelta - delta * CONTINUOUS_WHEEL_DELTA_PER_PX) < 1
	// The ratio also keeps page zoom, which scales Chromium's deltas into
	// fractions, from passing for WebKit's line fractions.
	return continuousRatio
		? !Number.isInteger(delta) &&
				Number.isInteger((delta * MAC_LINE_FRACTION) / MAC_PX_PER_LINE)
		: wheelDelta > 0 && wheelDelta % NOTCH_WHEEL_DELTA === 0
}

/**
 * Reads the device of a listener's wheel events. Decided once per stream: an
 * accelerated notch can match a trackpad delta by chance.
 */
export function createMouseWheelReader(): (event: WheelEvent) => boolean {
	let lastTime = -Infinity
	let fromMouse: boolean | null = null
	return (event) => {
		if (event.timeStamp - lastTime >= WHEEL_STREAM_GAP) fromMouse = null
		lastTime = event.timeStamp
		if (fromMouse !== null) return fromMouse
		// First: it must read `deltaMode` before any delta.
		const verdict = isMouseWheel(event)
		// Some engines open a gesture with an all-zero event, which tells nothing.
		if (event.deltaX !== 0 || event.deltaY !== 0) fromMouse = verdict
		return verdict
	}
}
