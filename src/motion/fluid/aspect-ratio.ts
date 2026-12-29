import { animate, type AnimationPlaybackControls } from 'motion'

// `aspectRatio({ ratio })` (`@celados/glaze/stylex/aspect-ratio`) writes the
// target ratio here. Public as `@celados/glaze/motion/aspect-ratio`.
const aspectRatioAttribute = 'data-aspect-ratio'

// beUI lib/ease.ts: shared-layout size and position changes.
const layoutSpring = {
	type: 'spring',
	stiffness: 360,
	damping: 32,
	mass: 0.6,
} as const

/**
 * BeUI AspectRatio's `animated` morph for a frame made with `aspectRatio()`:
 * when its ratio changes the frame glides to the new shape on the shared layout
 * spring instead of snapping. The `aspect-ratio` itself is animated, so the
 * frame's height and a `cover` child's crop scale together (beUI projects the
 * image layer for the same uniform scaling). Reduced motion skips the glide. A
 * change mid-glide continues from the shown ratio.
 *
 * Requires: `frame` carries `data-aspect-ratio` (its target ratio, as
 * `aspectRatio()` writes it), watched for changes. Writes: the frame's inline
 * `aspect-ratio` while it glides, removed when it settles. Returns the
 * cleanup.
 */
export function attachAspectRatioMotion(frame: HTMLElement) {
	const reduced = matchMedia('(prefers-reduced-motion: reduce)')
	const target = () => Number(frame.getAttribute(aspectRatioAttribute))
	let settled = target()
	let shown = settled
	let running: AnimationPlaybackControls | undefined
	const clear = () => {
		running?.stop()
		running = undefined
		frame.style.removeProperty('aspect-ratio')
	}
	const sync = () => {
		const next = target()
		if (!(next > 0) || next === settled) return
		const from = running ? shown : settled
		settled = next
		clear()
		if (reduced.matches || from === next) return
		shown = from
		// Apply the first frame before paint; animate() otherwise schedules it later.
		frame.style.aspectRatio = String(from)
		running = animate(from, next, {
			...layoutSpring,
			onUpdate: (value) => {
				shown = value
				frame.style.aspectRatio = String(value)
			},
			onComplete: clear,
		})
	}
	const changes = new MutationObserver(sync)
	changes.observe(frame, {
		attributes: true,
		attributeFilter: [aspectRatioAttribute],
	})
	const policy = () => {
		if (reduced.matches) clear()
	}
	reduced.addEventListener('change', policy)
	return () => {
		changes.disconnect()
		reduced.removeEventListener('change', policy)
		clear()
	}
}
