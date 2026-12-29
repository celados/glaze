// Fluid Functionalism banner (FF registry/default/banner.tsx `BannerMotion`).
// The appear and dismiss are CSS (src/styles/banner.stylex.ts): open and closed
// are states of the host (`inert` while closed), the row's track runs between 1fr and
// 0fr and the banner fades and grows or slides, all transitions on that
// attribute. A closed banner keeps its DOM. This holds the two things CSS
// cannot do. Public as `@celados/glaze/motion/banner`.
//
//   [host]            grid row; `inert` while closed
//     > div           the track's item
//       > div         the banner's wrapper (fades, grows or slides)
//         > [banner]

const FOCUSABLE =
	'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'

/**
 * Where keyboard focus goes when a banner holding it closes: the first
 * focusable element after the banner, else the last one before it.
 */
function focusNeighbour(banner: HTMLElement) {
	const candidates = Array.from(
		document.querySelectorAll<HTMLElement>(FOCUSABLE),
	).filter((el) => !banner.contains(el) && (el.checkVisibility?.() ?? true))
	const after = candidates.find(
		(el) =>
			banner.compareDocumentPosition(el) & Node.DOCUMENT_POSITION_FOLLOWING,
	)
	const before = candidates
		.filter(
			(el) =>
				banner.compareDocumentPosition(el) & Node.DOCUMENT_POSITION_PRECEDING,
		)
		.pop()
	;(after ?? before)?.focus({ preventScroll: true })
}

/** The gap a flex or grid column parent puts beside `host`, in px. */
function columnGap(host: HTMLElement) {
	const parent = host.parentElement
	if (!parent || parent.children.length < 2) return 0
	const style = getComputedStyle(parent)
	const column =
		(style.display.endsWith('flex') &&
			style.flexDirection.startsWith('column')) ||
		style.display.endsWith('grid')
	return column ? parseFloat(style.rowGap) || 0 : 0
}

/**
 * What a banner's CSS cannot do for itself.
 *
 * Requires: `host` carries `inert` while the banner is closed (the state the
 * CSS reads: a closed banner takes no input). Writes: `--banner-gap` on the
 * host, the row gap of a flex or grid column parent, which the closed host
 * gives back as a negative margin so nothing below jumps; and, when the host
 * closes with keyboard focus inside, focus on the nearest focusable neighbour
 * (after the banner, else before). Returns the cleanup.
 */
export function attachBannerMotion(host: HTMLElement) {
	const measure = () =>
		host.style.setProperty('--banner-gap', `${columnGap(host)}px`)
	measure()
	let closed = host.hasAttribute('inert')
	const state = new MutationObserver(() => {
		const next = host.hasAttribute('inert')
		if (next === closed) return
		closed = next
		if (!closed) return
		measure()
		if (host.contains(document.activeElement)) focusNeighbour(host)
	})
	state.observe(host, { attributes: true, attributeFilter: ['inert'] })
	return () => {
		state.disconnect()
		host.style.removeProperty('--banner-gap')
	}
}
