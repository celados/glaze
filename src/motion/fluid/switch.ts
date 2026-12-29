// Fluid Functionalism Switch drag (FF registry/radix/switch.tsx): the thumb
// follows the pointer across the track, and a release past the middle turns
// the switch to that side. This is the switch's only JavaScript motion, because
// CSS cannot follow a pointer. The travel, the hover pill, the press squash and
// the colors are CSS on UI SDK's attributes (src/styles/switch.stylex.ts).
//
// Framework-neutral: `createSwitchDrag()` returns pointer handlers for the
// frame the binding renders (the labeled row, or the switch itself), composed
// after the app's own, so an app `onPointerDown` that calls `preventDefault()`
// keeps a drag from starting. A release toggles by clicking the switch, the
// same path as a press, so a controlled owner or a canceled change refuses it
// like any other press. It reads only attributes the DOM contract lists
// (docs/ui-sdk-migration/dom-contract.md#switch).

// Pointer travel (px) before a press turns into a drag.
const DRAG_DEAD_ZONE = 2

type Drag = {
	pointerId: number
	frame: HTMLElement
	control: HTMLElement
	thumb: HTMLElement
	clientX: number
	/** Where the thumb sat when the press began, px from the track's start. */
	originX: number
	rtl: boolean
	dragging: boolean
	x: number
}

const controlOf = (frame: HTMLElement) =>
	frame.matches('[data-slot="switch"]')
		? frame
		: frame.querySelector<HTMLElement>('[data-slot="switch"]')

/**
 * The thumb's resting inset from the track's inline start (layout, no
 * translate).
 */
const insetOf = (control: HTMLElement, thumb: HTMLElement, rtl: boolean) =>
	rtl
		? control.clientWidth - thumb.offsetLeft - thumb.offsetWidth
		: thumb.offsetLeft

/** How far the thumb is translated from its resting spot, mid-transition too. */
function offset(control: HTMLElement, thumb: HTMLElement, rtl: boolean) {
	const track = control.getBoundingClientRect()
	const box = thumb.getBoundingClientRect()
	const from = rtl ? track.right - box.right : box.left - track.left
	return from - control.clientLeft - insetOf(control, thumb, rtl)
}

/** The farthest the thumb may travel: the track minus both insets. */
const range = (control: HTMLElement, thumb: HTMLElement, rtl: boolean) =>
	Math.max(
		0,
		control.clientWidth - 2 * insetOf(control, thumb, rtl) - thumb.offsetWidth,
	)

const release = (thumb: HTMLElement) => {
	thumb.style.removeProperty('translate')
	thumb.style.removeProperty('transition-property')
}

/**
 * The release of a drag still produces a click on the frame; it must not toggle
 * a second time. Swallowed in the capture phase, ahead of the label's
 * activation and of the switch's own handler.
 */
function swallowNextClick(frame: HTMLElement) {
	const swallow = (event: MouseEvent) => {
		event.preventDefault()
		event.stopImmediatePropagation()
	}
	frame.addEventListener('click', swallow, { capture: true, once: true })
	requestAnimationFrame(() =>
		frame.removeEventListener('click', swallow, { capture: true }),
	)
}

/**
 * The switch drag as pointer handlers (`onPointerDown`, `onPointerMove`,
 * `onPointerUp`, `onPointerCancel`) to spread on one element, the frame: a
 * `<label>` row around the switch, or the switch itself.
 *
 * Requires: the frame is, or contains, UI SDK's switch
 * (`[data-slot="switch"]`), which contains its thumb
 * (`[data-slot="switch-thumb"]`); a drag does not start while the switch has
 * `data-disabled` or `data-readonly`, or when an earlier handler called
 * `preventDefault()`. The frame should have `touch-action: none`
 * (`switchStyle().row` / a bare `track` do), so a finger drag is not taken as a
 * pan.
 *
 * Writes: during a drag, the thumb's inline `translate` and
 * `transition-property` (both removed on release) and pointer capture on the
 * frame. A release past the middle on the other side calls the switch's
 * `click()`, so the change goes through UI SDK (a controlled owner can refuse
 * it), and the click that follows on the frame is swallowed. Reads
 * `data-checked` to know the side.
 */
export function createSwitchDrag() {
	let drag: Drag | null = null

	const end = () => {
		if (!drag) return
		release(drag.thumb)
		if (drag.frame.hasPointerCapture(drag.pointerId))
			drag.frame.releasePointerCapture(drag.pointerId)
		drag = null
	}

	return {
		onPointerDown(event: PointerEvent & { currentTarget: HTMLElement }) {
			if (event.defaultPrevented) return
			if (event.pointerType === 'mouse' && event.button !== 0) return
			const frame = event.currentTarget
			const control = controlOf(frame)
			const thumb = control?.querySelector<HTMLElement>(
				'[data-slot="switch-thumb"]',
			)
			if (!control || !thumb) return
			if (control.matches('[data-disabled], [data-readonly]')) return
			const rtl = getComputedStyle(control).direction === 'rtl'
			const originX = offset(control, thumb, rtl)
			drag = {
				pointerId: event.pointerId,
				frame,
				control,
				thumb,
				clientX: event.clientX,
				originX,
				rtl,
				dragging: false,
				x: originX,
			}
		},
		onPointerMove(event: PointerEvent) {
			if (!drag || event.pointerId !== drag.pointerId) return
			const delta = (event.clientX - drag.clientX) * (drag.rtl ? -1 : 1)
			if (!drag.dragging) {
				if (Math.abs(delta) < DRAG_DEAD_ZONE) return
				drag.dragging = true
				drag.frame.setPointerCapture(drag.pointerId)
				// The pointer owns the travel now; the size morph keeps its spring.
				drag.thumb.style.setProperty('transition-property', 'width, height')
			}
			drag.x = Math.min(
				range(drag.control, drag.thumb, drag.rtl),
				Math.max(0, drag.originX + delta),
			)
			drag.thumb.style.setProperty(
				'translate',
				`${drag.rtl ? -drag.x : drag.x}px -50%`,
			)
		},
		onPointerUp(event: PointerEvent) {
			if (!drag || event.pointerId !== drag.pointerId) return
			const { dragging, control, frame, thumb, x, rtl } = drag
			end()
			if (!dragging) return
			// Releasing the inline travel lets the CSS transition carry the thumb
			// from where the pointer left it to the side the switch ends on.
			const on = x > range(control, thumb, rtl) / 2
			if (on !== control.hasAttribute('data-checked')) control.click()
			swallowNextClick(frame)
		},
		onPointerCancel(event: PointerEvent) {
			if (drag && event.pointerId === drag.pointerId) end()
		},
	}
}
