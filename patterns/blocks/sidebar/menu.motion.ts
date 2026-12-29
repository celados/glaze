// Fluid Functionalism sidebar menu scope (registry/default/sidebar-menu.tsx,
// `useMenuScope`): ONE fluid hover per SidebarMenu tree, gliding between every
// visible row, sub-menu rows included, so the hover moves from a parent into
// its children as one continuous piece. Built on Glaze's public fluid hover
// (`@celados/glaze/motion/fluid-hover`), which numbers the rows by selector.
//
//   ul[data-sidebar=menu]                       the hover's container
//     li[data-sidebar=menu-item|menu-sub-item]  a row
//       > [data-sidebar=menu-button|menu-sub-button]   what the hover measures
//
// A row's button, not its <li>, is what the hover measures: a row hosting an
// expanded sub-tree is a tall <li>. The active background and the keyboard
// ring are the buttons' own (CSS on `data-active` and `:focus-visible`), where
// FF draws them as overlays that travel between rows; a closed sub-tree's rows
// are unmounted (UI SDK's CollapsiblePanel), so they leave the hover and the
// keyboard order with it.

import { attachFluidHover } from '@celados/glaze/motion/fluid-hover'

type LayerStyle = Parameters<typeof attachFluidHover>[1]['highlight']

const ROW = '[data-sidebar="menu-item"], [data-sidebar="menu-sub-item"]'
const BUTTON = '[data-sidebar="menu-button"], [data-sidebar="menu-sub-button"]'
const NAV_KEYS = [
	'ArrowDown',
	'ArrowUp',
	'ArrowRight',
	'ArrowLeft',
	'Home',
	'End',
]

const same = (a: readonly HTMLElement[], b: readonly HTMLElement[]) =>
	a.length === b.length && a.every((el, i) => el === b[i])

export type SidebarMenuOptions = {
	/** The hover highlight's look (`fluidHoverHighlight()`). */
	highlight: LayerStyle
	/** The row (<li>) the highlight sits on, or null. */
	onHoverRow?: (row: HTMLElement | null) => void
	/** Every active row, in DOM order. */
	onActiveRows?: (rows: HTMLElement[]) => void
	/**
	 * Own the rows' roving tab stops and arrow keys (FF's menu scope). Off when a
	 * behavior layer already does.
	 *
	 * @default true
	 */
	rovingFocus?: boolean
}

export function attachFluidSidebarMenu(
	menu: HTMLElement,
	options: SidebarMenuOptions,
) {
	// This menu's own buttons, in DOM order (a menu nested inside a row's
	// content is its own scope).
	const buttons = () =>
		[...menu.querySelectorAll<HTMLElement>(BUTTON)].filter(
			(button) => button.closest('[data-sidebar="menu"]') === menu,
		)
	let activeRows: HTMLElement[] = []

	const detachHover = attachFluidHover(menu, {
		rows: BUTTON,
		highlight: options.highlight,
		onActiveChange(index) {
			const button =
				index === null
					? null
					: (menu.querySelector<HTMLElement>(
							`[data-fluid-hover-index="${index}"]`,
						) ?? null)
			options.onHoverRow?.(button?.closest<HTMLElement>(ROW) ?? null)
		},
	})

	const roving = options.rovingFocus ?? true
	const sync = () => {
		const all = buttons()
		const next = all
			.filter((button) => button.getAttribute('data-active') === 'true')
			.map((button) => button.closest<HTMLElement>(ROW) ?? button)
		if (roving) {
			// Roving tabindex: the enabled active rows' buttons are the menu's tab
			// stops; with none, the first enabled top-level row keeps the menu
			// keyboard-reachable (the arrow keys skip disabled rows the same way).
			// A sub button is a tab stop only while active.
			const enabled = (button: HTMLElement) =>
				!button.matches(':disabled, [aria-disabled="true"]')
			const isActive = (button: HTMLElement) =>
				button.getAttribute('data-active') === 'true' && enabled(button)
			const fallback = all.some(isActive)
				? undefined
				: all.find(
						(button) =>
							enabled(button) &&
							!button.matches('[data-sidebar="menu-sub-button"]'),
					)
			all.forEach((button) => {
				const stop = isActive(button) || button === fallback ? 0 : -1
				if (button.getAttribute('tabindex') !== String(stop))
					button.setAttribute('tabindex', String(stop))
			})
		}
		if (same(next, activeRows)) return
		activeRows = next
		options.onActiveRows?.(next)
	}

	let pending = false
	const mutations = new MutationObserver(() => {
		if (pending) return
		pending = true
		queueMicrotask(() => {
			pending = false
			sync()
		})
	})
	mutations.observe(menu, {
		childList: true,
		subtree: true,
		attributes: true,
		attributeFilter: ['data-active', 'disabled', 'aria-disabled'],
	})

	// Arrow/Home/End over every button in DOM order, sub rows included.
	const onKeyDown = (event: KeyboardEvent) => {
		if (!NAV_KEYS.includes(event.key)) return
		const items = buttons().filter(
			(button) =>
				!button.matches(':disabled, [aria-disabled="true"]') &&
				button.getClientRects().length > 0,
		)
		const current = items.indexOf(event.target as HTMLElement)
		if (current === -1) return
		event.preventDefault()
		// Keep handled arrows from also reaching window-level listeners.
		event.stopPropagation()
		if (event.key === 'Home') items[0]?.focus()
		else if (event.key === 'End') items[items.length - 1]?.focus()
		else {
			const next = ['ArrowDown', 'ArrowRight'].includes(event.key)
				? (current + 1) % items.length
				: (current - 1 + items.length) % items.length
			items[next]?.focus()
		}
	}
	if (roving) menu.addEventListener('keydown', onKeyDown)

	sync()

	return {
		/** Re-read the rows (a sub-tree toggled). */
		refreshVisibility: sync,
		destroy() {
			menu.removeEventListener('keydown', onKeyDown)
			mutations.disconnect()
			detachHover()
		},
	}
}

export type FluidSidebarMenu = ReturnType<typeof attachFluidSidebarMenu>
