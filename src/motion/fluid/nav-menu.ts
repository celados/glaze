// Fluid Functionalism NavMenu (registry/default/nav-menu.tsx): one fluid hover
// system over the links, a background that springs to the active route's row
// (`moderate`, leaving on the moderate exit tween), and a keyboard ring that
// follows the focused link on `fast`. Rows are `a[data-nav-index]`; the
// active route is the link with `aria-current="page"`. Public as
// `@celados/glaze/motion/nav-menu`.

import type { LayerStyle } from './layer'

import { shape } from '../../styles/tokens.stylex'
import {
	createFluidHoverController,
	type ItemRect,
} from './fluid-hover-controller'
import { createRingLayer } from './ring'
import { createSelectionLayer } from './selection'
import { resolvePx } from './springs'

const ROW = 'a[data-nav-index]'

export type FluidNavMenuOptions = {
	/**
	 * The hover highlight's look, `{ class, style }`
	 * (`navMenuStyle().highlight()`).
	 */
	highlight: LayerStyle
	/** The active route's background (`navMenuStyle().active()`). */
	active: LayerStyle
	/** The keyboard focus ring (`navMenuStyle().ring()`). */
	ring: LayerStyle
	/** The lit link's index (hover or keyboard focus), or null. */
	onActiveChange?: (index: number | null) => void
	/** The active route's index, or null when no link is current. */
	onActiveRoute?: (index: number | null) => void
}

/**
 * The NavMenu's motion and keyboard on a `<nav>` (or any list container).
 *
 * Requires: the links are `<a data-nav-index={n}>` descendants (n from 0, in
 * order), and the active route's link carries `aria-current="page"`. Both are
 * watched, so links and the route may change while attached. Writes: three
 * absolutely positioned layers inserted into `nav` (the hover highlight, the
 * route background, the focus ring, each wearing its option's `{ class, style
 * }`), and each link's `tabindex` (a roving tab stop on the route, else the
 * first link). Arrow keys, Home and End move focus between links. Returns the
 * cleanup.
 */
export function attachFluidNavMenu(
	nav: HTMLElement,
	options: FluidNavMenuOptions,
) {
	let rects: readonly ItemRect[] = []
	let routeIndex: number | null = null
	let focused: number | null = null
	const links = new Map<number, HTMLElement>()
	const release = new Map<number, () => void>()

	const activeRect = () =>
		routeIndex === null ? null : (rects[routeIndex] ?? null)
	const hover = createFluidHoverController(nav, nav, {
		axis: 'y',
		highlight: options.highlight,
		onActiveChange: options.onActiveChange,
		onRectsChange(next) {
			rects = next
			render()
		},
		onMeasured() {
			render()
		},
	})
	const active = createSelectionLayer(nav, options.active)
	const ring = createRingLayer(nav, options.ring)

	function render() {
		const rect = activeRect()
		const R = resolvePx(nav, shape.bg, 8)
		active.render(
			rect
				? [
						{
							key: 'route',
							...rect,
							radii: [R, R, R, R],
							instant: false,
							exitInstant: false,
							delayCorners: false,
						},
					]
				: [],
		)
		ring.update(focused === null ? null : (rects[focused] ?? null))
		hover.update()
	}
	const syncTabStops = () => {
		// Roving tabindex: the active-route link is the tab stop; with no route
		// matched, the first link keeps the menu keyboard-reachable.
		for (const [index, link] of links)
			link.setAttribute(
				'tabindex',
				String(
					routeIndex === index
						? 0
						: routeIndex !== null
							? -1
							: index === 0
								? 0
								: -1,
				),
			)
	}
	const resolveRoute = () => {
		let next: number | null = null
		for (const [index, link] of links)
			if (link.getAttribute('aria-current') === 'page') next = index
		if (next === routeIndex) return
		routeIndex = next
		options.onActiveRoute?.(next)
		syncTabStops()
		render()
	}
	const sync = () => {
		const found = new Map<number, HTMLElement>()
		for (const link of nav.querySelectorAll<HTMLElement>(ROW))
			found.set(Number(link.dataset.navIndex), link)
		for (const [index, link] of links)
			if (found.get(index) !== link) {
				release.get(index)?.()
				release.delete(index)
				links.delete(index)
			}
		for (const [index, link] of found)
			if (!links.has(index)) {
				links.set(index, link)
				release.set(index, hover.register(index, link))
			}
		hover.prune()
		syncTabStops()
		resolveRoute()
	}
	const mutations = new MutationObserver(sync)
	mutations.observe(nav, {
		childList: true,
		subtree: true,
		attributes: true,
		attributeFilter: ['aria-current', 'data-nav-index'],
	})

	const onFocusIn = (event: FocusEvent) => {
		const target = event.target as HTMLElement
		const link = target.closest<HTMLElement>(ROW)
		if (!link) return
		const index = Number(link.dataset.navIndex)
		hover.setActive(index)
		focused = target.matches(':focus-visible') ? index : null
		render()
	}
	const onFocusOut = (event: FocusEvent) => {
		if (nav.contains(event.relatedTarget as Node | null)) return
		focused = null
		render()
		hover.setActive(null)
	}
	const onKeyDown = (event: KeyboardEvent) => {
		const items = [...nav.querySelectorAll<HTMLElement>(ROW)]
		const current = items.indexOf(event.target as HTMLElement)
		if (current === -1) return
		if (
			['ArrowDown', 'ArrowUp', 'ArrowRight', 'ArrowLeft'].includes(event.key)
		) {
			event.preventDefault()
			const next = ['ArrowDown', 'ArrowRight'].includes(event.key)
				? (current + 1) % items.length
				: (current - 1 + items.length) % items.length
			items[next]?.focus()
		} else if (event.key === 'Home') {
			event.preventDefault()
			items[0]?.focus()
		} else if (event.key === 'End') {
			event.preventDefault()
			items[items.length - 1]?.focus()
		}
	}
	nav.addEventListener('focusin', onFocusIn)
	nav.addEventListener('focusout', onFocusOut)
	nav.addEventListener('keydown', onKeyDown)
	sync()

	return () => {
		nav.removeEventListener('focusin', onFocusIn)
		nav.removeEventListener('focusout', onFocusOut)
		nav.removeEventListener('keydown', onKeyDown)
		mutations.disconnect()
		release.forEach((fn) => fn())
		release.clear()
		active.destroy()
		ring.destroy()
		hover.destroy()
	}
}
