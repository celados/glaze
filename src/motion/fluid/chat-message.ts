// Fluid Functionalism ChatMessage (FF registry/default/chat-message.tsx): a
// transcript entry that enters with `initial {opacity 0, y 8, scale .96}` ->
// `animate` on the `moderate` spring, and `layout="position"`, so earlier
// messages slide to their new place when one is appended or one above them
// resizes. FF composes framer-motion's `motion.div`; this replays both against
// the DOM so a binding only renders the message.
//
// Layout motion waits for the entrance to finish (FF `layout={entered ?
// "position" : false}`): page load still moves things (the column settles to
// its width, fonts swap), and a message mid-entrance would glide sideways on top
// of its own rise. A message that skips the entrance (FF wraps the list in
// `AnimatePresence initial={false}` so messages already sent play none) is
// entered from the start.
//
// The layout move is a numeric spring 0 -> 1 over the old-to-new offset delta
// (framer's projection does the same), written as the `translate` property so it
// composes outside the entrance transform. Only position is animated (the
// `"position"` flavour): size changes snap. An interrupted move restarts from
// the current visual offset. Reduced motion drops the travel and the scale and
// keeps the fade. Public as `@celados/glaze/motion/chat-message`.

import { animate, type AnimationPlaybackControls } from 'motion'

import { prefersReducedMotion, resolveSpring } from './springs'

/**
 * A transcript entry's entrance and layout motion.
 *
 * Requires: `element` is one message among its siblings in the transcript (its
 * parent's children are watched, so an appended or resized sibling moves it).
 * With `entrance: false` (a message already in the transcript at first render)
 * it skips the entrance. Writes the element's inline `opacity`, `transform`
 * (the entrance) and `translate` (the layout move). Options are read at attach.
 * Returns the cleanup.
 */
export function attachChatMessage(
	element: HTMLElement,
	options: { entrance?: boolean } = {},
) {
	const reduced = prefersReducedMotion()
	const spring = resolveSpring(element, 'moderate')
	let entered = options.entrance === false
	let layout = { x: element.offsetLeft, y: element.offsetTop }
	let entrance: AnimationPlaybackControls | undefined
	if (!entered) {
		// The mount is already invisible: the entrance starts from its first frame.
		element.style.opacity = '0'
		element.style.transform = reduced ? '' : 'translateY(8px) scale(0.96)'
		const playing = animate(
			element,
			reduced
				? { opacity: [0, 1] }
				: { opacity: [0, 1], y: [8, 0], scale: [0.96, 1] },
			spring,
		)
		entrance = playing
		playing.finished.then(
			() => {
				// Settle on the stylesheet's rest state, not an inline transform.
				element.style.transform = ''
				// Layout moves from here: whatever settled during the entrance is
				// the baseline, not a move to animate.
				layout = { x: element.offsetLeft, y: element.offsetTop }
				entered = true
			},
			() => {},
		)
	}
	let offset = { x: 0, y: 0 }
	let move: AnimationPlaybackControls | undefined
	const place = () => {
		element.style.translate = `${offset.x}px ${offset.y}px`
	}
	const measure = () => {
		const next = { x: element.offsetLeft, y: element.offsetTop }
		if (!entered) {
			layout = next
			return
		}
		const dx = layout.x + offset.x - next.x
		const dy = layout.y + offset.y - next.y
		layout = next
		if (!dx && !dy) return
		move?.stop()
		const from = { x: dx, y: dy }
		offset = { ...from }
		place()
		if (reduced) {
			offset = { x: 0, y: 0 }
			element.style.translate = ''
			return
		}
		const controls = animate(0, 1, {
			...resolveSpring(element, 'moderate'),
			onUpdate: (progress) => {
				offset = { x: from.x * (1 - progress), y: from.y * (1 - progress) }
				place()
			},
		})
		move = controls
		controls.finished.then(
			() => {
				if (move !== controls) return
				move = undefined
				offset = { x: 0, y: 0 }
				element.style.translate = ''
			},
			() => {},
		)
	}

	// Anything that shifts this message: a sibling added or removed, a sibling
	// (or the list) resizing, e.g. a streamed reply growing above it.
	const parent = element.parentElement
	const resize = new ResizeObserver(measure)
	const watched = new Set<Element>()
	const watch = () => {
		const next = new Set<Element>(
			parent ? [parent, ...parent.children] : [element],
		)
		for (const node of watched)
			if (!next.has(node)) {
				resize.unobserve(node)
				watched.delete(node)
			}
		for (const node of next)
			if (!watched.has(node)) {
				resize.observe(node)
				watched.add(node)
			}
	}
	const mutations = new MutationObserver(() => {
		watch()
		measure()
	})
	if (parent) mutations.observe(parent, { childList: true })
	watch()

	return () => {
		mutations.disconnect()
		resize.disconnect()
		entrance?.stop()
		move?.stop()
	}
}
