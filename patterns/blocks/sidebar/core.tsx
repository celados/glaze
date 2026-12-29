import type { IconComponent } from '@celados/glaze/primitives/icon'
import type { JSX } from '@solidjs/web'

import {
	IconChevronRight,
	IconPanelLeft,
	IconPanelRight,
} from '@celados/glaze/icons'
import { motion } from '@celados/glaze/motion'
import {
	exitFallbackMs,
	fluidSpring,
	prefersReducedMotion,
	resolveExit,
	resolveSpring,
} from '@celados/glaze/springs'
import { button, buttonStyle } from '@celados/glaze/stylex/button'
import { surfaceStyleList } from '@celados/glaze/stylex/surface'
import { tooltipStyle } from '@celados/glaze/stylex/tooltip'
import { SurfaceProvider, useSurface } from '@celados/glaze/surface'
import { size } from '@celados/glaze/tokens.stylex'
import { Tooltip, TooltipContent, TooltipTrigger } from '@celados/glaze/tooltip'
import { dynamic } from '@solidjs/web'
import * as stylex from '@stylexjs/stylex'
import {
	Collapsible,
	CollapsiblePanel,
	CollapsibleTrigger,
} from '@ui-sdk/solid/collapsible'
import { TooltipShortcut } from '@ui-sdk/solid/tooltip'
import { animate, type AnimationPlaybackControls } from 'motion'
import {
	createContext,
	createEffect,
	createMemo,
	createSignal,
	omit,
	onSettled,
	Show,
	untrack,
	useContext,
} from 'solid-js'

import {
	groupActionMarker,
	headerMarker,
	peekStripMarker,
	railMarker,
	shellMarker,
} from './markers.stylex'
import { createMotionStyle, type MotionStyle } from './motion-style'
import { composeProps } from './render-slot'
import { sidebarStyles as s } from './styles'

// ─── Constants ───────────────────────────────────────────────────────────────

export const SIDEBAR_COOKIE_NAME = 'sidebar_state'
export const SIDEBAR_COOKIE_MAX_AGE = 60 * 60 * 24 * 7
export const SIDEBAR_WIDTH = '16rem'
export const SIDEBAR_WIDTH_MOBILE = '18rem'
/**
 * Bare-key toggle defaults: "[" for a left sidebar, "]" for a right one. Bare
 * (no ⌘/Ctrl) so the browser's history shortcuts stay untouched.
 */
export const SIDEBAR_KEYBOARD_SHORTCUT = '['
export const SIDEBAR_KEYBOARD_SHORTCUT_RIGHT = ']'
/** Drag-resize clamp for the built-in rail handle (px). */
export const SIDEBAR_MIN_WIDTH = 160
export const SIDEBAR_MAX_WIDTH = 360
/**
 * Dragging this far past the minimum width collapses the sidebar instead of
 * bottoming out: the "throw it at the edge to dismiss" affordance of native
 * apps.
 */
export const SIDEBAR_COLLAPSE_SLOP = 56

// ─── Context ─────────────────────────────────────────────────────────────────

export type SidebarSide = 'left' | 'right'
export type SidebarVariant = 'sidebar' | 'floating' | 'inset'
/**
 * How the desktop sidebar collapses: off the edge (`offcanvas`), to a rail of
 * its rows' icons (`icon`), or not at all (`none`).
 */
export type SidebarCollapsible = 'offcanvas' | 'icon' | 'none'

/**
 * The sidebar's state. Every field reads live (a getter over a signal): read it
 * inside JSX or an effect, not once at setup.
 */
export type SidebarContextValue = {
	readonly state: 'expanded' | 'collapsed'
	readonly open: boolean
	setOpen: (open: boolean | ((previous: boolean) => boolean)) => void
	readonly openMobile: boolean
	setOpenMobile: (open: boolean | ((previous: boolean) => boolean)) => void
	readonly isMobile: boolean
	toggleSidebar: () => void
	/** Live rail width: the rail's drag-resize updates it. */
	readonly width: string
	setWidth: (width: string) => void
	readonly widthMobile: string
	readonly mobileBreakpoint: number
	/** Which edge the rendered Sidebar sits on (registered by `<Sidebar>`). */
	readonly side: SidebarSide
	/** Internal: `<Sidebar>` reports its side for the shortcut and the rail. */
	registerSide: (side: SidebarSide) => void
	/** The resolved toggle key ("[" / "]" / custom / null when disabled). */
	readonly shortcut: string | null
	/**
	 * Collapsed-peek mode: reveal the sidebar as a floating overlay from the
	 * collapsed edge on hover or click, without pinning it open.
	 */
	readonly peek: 'hover' | 'click' | 'none'
	/** True while the collapsed sidebar is peeking as an overlay. */
	readonly isPeeking: boolean
	setIsPeeking: (peeking: boolean) => void
	/**
	 * Shared hover-intent machinery for the peek: ONE timer serves every
	 * affordance that can float the rail out (the edge strip, the trigger), so
	 * crossing between them, or into the peeked card, cancels a pending dismissal
	 * instead of racing a second timer.
	 */
	schedulePeek: () => void
	scheduleDismissPeek: () => void
	cancelPeekTimer: () => void
	/**
	 * Internal: true while the rail is being drag-resized (disables the width
	 * spring so the panel tracks the pointer 1:1).
	 */
	readonly isResizing: boolean
	setIsResizing: (resizing: boolean) => void
	/**
	 * The provider's visible SidebarTrigger: where focus returns when the
	 * drawer closes, however it was opened (a tap, the shortcut, code).
	 */
	trigger: () => HTMLElement | undefined
}

// Mounted-provider registry for the global toggle shortcut. The listener has to
// be global (the key works without focus in the sidebar), but only ONE provider
// may answer a keypress: the innermost one containing focus, or, when focus is
// outside every provider, the OUTERMOST mounted one (the app-shell provider that
// wraps everything else; mount order cannot be used because a persistent layout
// provider mounts once while demos mount later on navigation).
const mountedProviders: HTMLElement[] = []

const SidebarContext = createContext<SidebarContextValue>()

export function useSidebar(): SidebarContextValue {
	return useContext(SidebarContext)
}

// ─── SidebarProvider ─────────────────────────────────────────────────────────

// Native attributes land on the wrapper div (data-slot="sidebar-wrapper").
type SidebarProviderOwn = {
	defaultOpen?: boolean
	open?: boolean
	onOpenChange?: (open: boolean) => void
	/**
	 * Persist the desktop open state to the `sidebar_state` cookie so a server
	 * layout can read it back into `defaultOpen`. Mobile state never persists.
	 *
	 * @default true
	 */
	persist?: boolean
	/**
	 * Bare-key toggle shortcut. Defaults to "[" for a left sidebar and "]" for a
	 * right one; `null` disables it.
	 */
	shortcut?: string | null
	/**
	 * Viewport width (px) below which the sidebar renders as a drawer. @default
	 * 768
	 */
	mobileBreakpoint?: number
	/**
	 * While collapsed, reveal the sidebar as a floating overlay from the edge: on
	 * hover (with intent delay) or on click of the edge strip. Peeking never pins
	 * the sidebar or writes the cookie.
	 *
	 * @default 'none'
	 */
	peek?: 'hover' | 'click' | 'none'
	width?: string
	widthMobile?: string
	class?: string
	/** Compose overrides on the wrapper before serialization. */
	styles?: stylex.StyleXStyles
	style?: JSX.CSSProperties | string
	children?: JSX.Element
}
export type SidebarProviderProps = Omit<
	JSX.HTMLAttributes<HTMLDivElement>,
	keyof SidebarProviderOwn
> &
	SidebarProviderOwn

export const styleText = (style: JSX.CSSProperties | string | undefined) =>
	typeof style === 'string'
		? style
		: Object.entries(style ?? {})
				.map(([key, value]) => `${key}:${value}`)
				.join(';')

export function SidebarProvider(props: SidebarProviderProps) {
	const [isMobile, setIsMobile] = createSignal(false)
	const [openMobile, setOpenMobile] = createSignal(false)
	const [side, setSide] = createSignal<SidebarSide>('left')
	const [width, setWidth] = createSignal(
		untrack(() => props.width ?? SIDEBAR_WIDTH),
	)
	const [isResizing, setIsResizing] = createSignal(false)
	const [internalOpen, setInternalOpen] = createSignal(
		untrack(() => props.defaultOpen ?? true),
	)
	const [isPeeking, setIsPeeking] = createSignal(false)
	let wrapper!: HTMLDivElement

	// The media query corrects the server's "desktop" before interaction.
	createEffect(
		() => props.mobileBreakpoint ?? 768,
		(breakpoint) => {
			const query = matchMedia(`(max-width: ${breakpoint - 1}px)`)
			// Crossing the breakpoint unmounts or mounts the drawer: it starts
			// closed each time, never reopening on its own from an old visit.
			const onChange = () => {
				setIsMobile(query.matches)
				setOpenMobile(false)
			}
			onChange()
			query.addEventListener('change', onChange)
			return () => query.removeEventListener('change', onChange)
		},
	)
	onSettled(() => {
		mountedProviders.push(wrapper)
		return () => {
			const index = mountedProviders.indexOf(wrapper)
			if (index !== -1) mountedProviders.splice(index, 1)
		}
	})

	// The prop is the starting point; the rail's drag-resize updates it live.
	createEffect(
		() => props.width ?? SIDEBAR_WIDTH,
		(next) => {
			setWidth(next)
		},
		{ defer: true },
	)

	// Default shortcut mirrors the sidebar's edge: "[" left, "]" right.
	const shortcut = () =>
		props.shortcut === undefined
			? side() === 'right'
				? SIDEBAR_KEYBOARD_SHORTCUT_RIGHT
				: SIDEBAR_KEYBOARD_SHORTCUT
			: props.shortcut
	const open = createMemo(() => props.open ?? internalOpen())
	const setOpen = (value: boolean | ((previous: boolean) => boolean)) => {
		const next = typeof value === 'function' ? value(open()) : value
		if (props.onOpenChange) props.onOpenChange(next)
		else setInternalOpen(next)
		if (props.persist ?? true)
			document.cookie = `${SIDEBAR_COOKIE_NAME}=${next}; path=/; max-age=${SIDEBAR_COOKIE_MAX_AGE}`
	}
	const toggleSidebar = () => {
		if (isMobile()) setOpenMobile((previous) => !previous)
		else setOpen((previous) => !previous)
	}

	// Collapsed-peek overlay state. Pinning the sidebar open (or disabling the
	// mode) always dismisses the peek, including a PENDING intent timer, or a
	// hover armed just before the pin would fire on an open sidebar.
	let peekTimer: ReturnType<typeof setTimeout> | undefined
	const cancelPeekTimer = () => {
		clearTimeout(peekTimer)
		peekTimer = undefined
	}
	createEffect(
		() => ({ open: open(), peek: props.peek ?? 'none' }),
		({ open, peek }) => {
			if (open || peek === 'none') {
				cancelPeekTimer()
				setIsPeeking(false)
			}
		},
	)
	const schedulePeek = () => {
		cancelPeekTimer()
		peekTimer = setTimeout(() => setIsPeeking(true), 150)
	}
	const scheduleDismissPeek = () => {
		cancelPeekTimer()
		peekTimer = setTimeout(() => setIsPeeking(false), 250)
	}
	onSettled(() => {
		return cancelPeekTimer
	})

	// The bare shortcut key toggles the sidebar app-wide: bound to the provider's
	// lifetime, skipped while typing, and skipped when a modifier is held so
	// ⌘[ / ⌘] keep their browser meaning.
	createEffect(shortcut, (key) => {
		if (key == null) return
		const onKeyDown = (event: KeyboardEvent) => {
			if (event.key.toLowerCase() !== key.toLowerCase()) return
			if (event.metaKey || event.ctrlKey || event.altKey) return
			const target = event.target as HTMLElement
			if (
				target.tagName === 'INPUT' ||
				target.tagName === 'TEXTAREA' ||
				target.tagName === 'SELECT' ||
				target.isContentEditable
			)
				return
			// Only one mounted provider answers (see mountedProviders). Providers
			// can NEST (an app shell wrapping doc previews), so containment alone is
			// not enough: the innermost provider containing focus wins.
			const root = wrapper
			if (!root) return
			if (root.contains(target)) {
				if (
					mountedProviders.some(
						(el) => el !== root && root.contains(el) && el.contains(target),
					)
				)
					return
				// The focused element itself WRAPS another provider (a preview frame
				// holding keyboard scope for the demo inside it): the wrapped one
				// answers, not this ancestor shell.
				if (mountedProviders.some((el) => el !== root && target.contains(el)))
					return
			} else {
				// Focus outside this provider. A focused element that WRAPS providers
				// scopes the key to what it wraps: the outermost wrapped provider
				// answers. Focus on <body> wraps every provider, which degenerates to
				// the original rule: the OUTERMOST provider overall answers.
				const wrapped = mountedProviders.filter((el) => target.contains(el))
				if (wrapped.length > 0) {
					const outermost = wrapped.find(
						(el) =>
							!wrapped.some((other) => other !== el && other.contains(el)),
					)
					if (outermost !== root) return
				} else {
					if (mountedProviders.some((el) => el !== root && el.contains(target)))
						return
					const outermost = mountedProviders.find(
						(el) =>
							!mountedProviders.some(
								(other) => other !== el && other.contains(el),
							),
					)
					if (outermost !== root) return
				}
			}
			event.preventDefault()
			toggleSidebar()
		}
		window.addEventListener('keydown', onKeyDown)
		return () => window.removeEventListener('keydown', onKeyDown)
	})

	const value: SidebarContextValue = {
		get state() {
			return open() ? 'expanded' : 'collapsed'
		},
		get open() {
			return open()
		},
		setOpen,
		get openMobile() {
			return openMobile()
		},
		setOpenMobile: (next) => {
			setOpenMobile(next)
		},
		get isMobile() {
			return isMobile()
		},
		toggleSidebar,
		get width() {
			return width()
		},
		setWidth: (next) => {
			setWidth(next)
		},
		get widthMobile() {
			return props.widthMobile ?? SIDEBAR_WIDTH_MOBILE
		},
		get mobileBreakpoint() {
			return props.mobileBreakpoint ?? 768
		},
		get side() {
			return side()
		},
		registerSide: (next) => {
			setSide(next)
		},
		get shortcut() {
			return shortcut() ?? null
		},
		get peek() {
			return props.peek ?? 'none'
		},
		get isPeeking() {
			return isPeeking()
		},
		setIsPeeking: (next) => {
			setIsPeeking(next)
		},
		schedulePeek,
		scheduleDismissPeek,
		cancelPeekTimer,
		get isResizing() {
			return isResizing()
		},
		setIsResizing: (next) => {
			setIsResizing(next)
		},
		trigger: () =>
			[
				...(wrapper?.querySelectorAll<HTMLElement>(
					'[data-sidebar="trigger"]',
				) ?? []),
			].find((element) => element.checkVisibility()),
	}
	const native = omit(
		props,
		'defaultOpen',
		'open',
		'onOpenChange',
		'persist',
		'shortcut',
		'mobileBreakpoint',
		'peek',
		'width',
		'widthMobile',
		'class',
		'styles',
		'style',
		'children',
	)
	const attrs = () => stylex.attrs(s.provider, props.styles)
	return (
		<SidebarContext value={value}>
			<div
				{...native}
				ref={(el: HTMLDivElement) => {
					wrapper = el
				}}
				data-slot="sidebar-wrapper"
				{...attrs()}
				class={[attrs().class, props.class].filter(Boolean).join(' ')}
				// oxlint-disable-next-line glaze-stylex/no-conflicting-attrs -- sidebar sizes merge the spread's own style and the caller's explicitly
				style={`--sidebar-width:${width()};--sidebar-width-mobile:${props.widthMobile ?? SIDEBAR_WIDTH_MOBILE};${attrs().style ?? ''}${styleText(props.style)}`}
			>
				{props.children}
			</div>
		</SidebarContext>
	)
}

// ─── Icon rail ───────────────────────────────────────────────────────────────

/**
 * Internal: what the parts inside the desktop shell read about the icon rail.
 * `enabled`: the shell collapses to a rail (`collapsible="icon"`), so its rows
 * carry a label tooltip. `collapsed`: the rows wear the rail layout (icon only,
 * wide parts hidden). Outside a shell (the mobile sheet, a menu elsewhere) both
 * are false.
 */
export type IconRailState = {
	readonly enabled: boolean
	readonly collapsed: boolean
	/** The edge the rail sits on: tooltips open away from it. */
	readonly side: SidebarSide
}
const IconRailContext = createContext<IconRailState>({
	enabled: false,
	collapsed: false,
	side: 'left',
})
export function useIconRail(): IconRailState {
	return useContext(IconRailContext)
}

/**
 * The rail's width: the `size.sidebarIcon` token plus the variant's own chrome
 * (the sidebar variant's 1px border, the floating card's 8px inset each side).
 * The width spring needs a px length it can interpolate, so the shell measures
 * it where it sits (density and scaling resolved there).
 */
function railWidthCss(variant: SidebarVariant, bordered: boolean) {
	const chrome =
		variant === 'floating' ? 16 : variant === 'sidebar' && bordered ? 1 : 0
	return `calc(${size.sidebarIcon} + ${chrome}px)`
}
function measureRail(element: HTMLElement, css: string) {
	const probe = document.createElement('div')
	probe.style.cssText = `position:absolute;visibility:hidden;pointer-events:none;width:${css}`
	element.appendChild(probe)
	const width = probe.getBoundingClientRect().width
	probe.remove()
	return `${width}px`
}

// ─── Slot helper (function-form `render`) ────────────────────────────────────

/**
 * Parts that FF renders through `render={<Link/>}` / `asChild` take a function
 * form here, as everywhere in Glaze: `render` receives the props the part would
 * put on its element (class, data attributes, handlers, children) and returns
 * the element.
 */
export type { RenderProp } from './render-slot'

export const joinClass = (...names: (string | undefined | false)[]) =>
	names.filter(Boolean).join(' ')

// ─── SidebarShell (shared desktop DOM) ───────────────────────────────────────

const breakpointHidden = {
	640: s.bpHidden640,
	768: s.bpHidden768,
	1024: s.bpHidden1024,
	1280: s.bpHidden1280,
} as Record<number, stylex.StyleXStyles | undefined>
const breakpointFade = {
	640: s.bpFade640,
	768: s.bpFade768,
	1024: s.bpFade1024,
	1280: s.bpFade1280,
} as Record<number, stylex.StyleXStyles | undefined>

type SidebarShellOwn = {
	side: SidebarSide
	variant: SidebarVariant
	/** `offcanvas` slides the panel away; `icon` narrows it to the icon rail. */
	collapsible?: Exclude<SidebarCollapsible, 'none'>
	/** The `sidebar` variant's inner-edge border. @default true */
	bordered?: boolean
	/**
	 * Render the built-in resize/collapse rail handle. `false` hides it and
	 * disables drag-resize; the trigger and keyboard shortcut still toggle.
	 *
	 * @default true
	 */
	rail?: boolean
	/**
	 * Pin the rail's tooltip open (`true`) or closed (`false`); `undefined`
	 * leaves it on hover. Dragging always hides it.
	 */
	railTooltipOpen?: boolean
	class?: string
	styles?: stylex.StyleXStyles
	style?: JSX.CSSProperties | string
	children?: JSX.Element
}
export type SidebarShellProps = Omit<
	JSX.HTMLAttributes<HTMLDivElement>,
	keyof SidebarShellOwn | 'ref'
> &
	SidebarShellOwn

/**
 * Internal: the expanded/collapsed desktop rail. An in-flow sticky column
 * animates its width (this is what reflows the inset) while the fixed-width
 * panel inside slides out under overflow clipping: container-relative, so the
 * whole sidebar works inside any bounded frame, not just the viewport. Ships
 * the resize/collapse rail handle on its inner edge by default.
 */
export function SidebarShell(props: SidebarShellProps) {
	const sb = useSidebar()
	const native = omit(
		props,
		'side',
		'variant',
		'collapsible',
		'bordered',
		'rail',
		'railTooltipOpen',
		'class',
		'styles',
		'style',
		'children',
	)
	let shell: HTMLDivElement | undefined
	const substrate = useSurface()
	const floatingLevel = Math.min(substrate + 1, 8)
	const [dragFlip, setDragFlip] = createSignal(false)
	const [pinHold, setPinHold] = createSignal(false)

	// Collapsed-peek: the edge strip reveals the sidebar as a floating overlay
	// without pinning it. Hover mode uses small intent/leave delays; both modes
	// dismiss on Escape or an outside press. `!isResizing`: a drag can preview the
	// collapsed state mid-gesture; the shell must not swap to the peek strip then,
	// or it would unmount the rail holding the pointer capture and kill the drag.
	const iconMode = () => props.collapsible === 'icon'
	const peekEnabled = () =>
		sb.peek !== 'none' && !iconMode() && !sb.open && !sb.isResizing
	createEffect(
		() => ({ enabled: peekEnabled(), peeking: sb.isPeeking, peek: sb.peek }),
		({ enabled, peeking, peek }) => {
			if (!(enabled && peeking)) return
			const onKeyDown = (event: KeyboardEvent) => {
				if (event.key === 'Escape') sb.setIsPeeking(false)
			}
			const onPointerDown = (event: PointerEvent) => {
				if (!shell?.contains(event.target as Node)) sb.setIsPeeking(false)
			}
			// Hover mode holds the peek by geometric containment, not enter/leave: a
			// portalled tooltip or menu covering the card steals the hit-test and
			// fires pointerleave on the shell even though the cursor never left the
			// sidebar. Dismissal is armed only when the pointer's position actually
			// crosses out of the overlay's box (with a little margin), and disarmed
			// the moment it crosses back.
			let wasInside = true
			const onPointerMove = (event: PointerEvent) => {
				const overlay = shell?.querySelector('[data-sidebar="peek"]') ?? shell
				if (!overlay) return
				const box = overlay.getBoundingClientRect()
				const inside =
					event.clientX >= box.left - 8 &&
					event.clientX <= box.right + 8 &&
					event.clientY >= box.top - 8 &&
					event.clientY <= box.bottom + 8
				if (inside) {
					// Unconditional (not transition-gated): another surface's leave may
					// have armed a dismissal while the pointer was already inside.
					wasInside = true
					sb.cancelPeekTimer()
				} else if (wasInside) {
					wasInside = false
					sb.scheduleDismissPeek()
				}
			}
			document.addEventListener('keydown', onKeyDown)
			document.addEventListener('pointerdown', onPointerDown)
			if (peek === 'hover')
				document.addEventListener('pointermove', onPointerMove)
			return () => {
				document.removeEventListener('keydown', onKeyDown)
				document.removeEventListener('pointerdown', onPointerDown)
				document.removeEventListener('pointermove', onPointerMove)
			}
		},
	)

	// Pinning open from an active peek: the panel is already fully on screen as
	// the overlay card, so while the width spring makes room the shell must not
	// clip, or the visible sidebar wipes in from a mask it never left. Detected
	// synchronously (the provider clears isPeeking an effect later); the state
	// hold keeps the clip off through the spring.
	let previousOpenForPin = untrack(() => sb.open)
	const pinnedFromPeek = createMemo(() => {
		const open = sb.open
		const flipped = previousOpenForPin !== open
		previousOpenForPin = open
		return (flipped && open && sb.isPeeking) || pinHold()
	})
	// The release timer outlives the effect's rerun: pinning clears isPeeking
	// right after, and a per-run cleanup would cancel the only reset.
	let pinTimer: ReturnType<typeof setTimeout> | undefined
	createEffect(
		() => sb.open && sb.isPeeking,
		(pinning) => {
			if (!pinning) return
			setPinHold(true)
			clearTimeout(pinTimer)
			pinTimer = setTimeout(
				() => setPinHold(false),
				exitFallbackMs(fluidSpring.slow),
			)
		},
	)
	onSettled(() => {
		return () => clearTimeout(pinTimer)
	})

	// The width and the panel's slide share one transition. Drag-resize needs the
	// panel glued to the pointer; the spring resumes for open/close. Open/close
	// ride the SLOW tier: a whole column moving is the largest thing this
	// component animates (the sheet and peek stay on moderate). Mid-drag open
	// flips (the collapse preview and its drag-back rescue) ride the moderate
	// tier; `dragFlip` holds the spring through its settle so pointer moves landing
	// right after a flip retarget the spring instead of snapping.
	//
	// Icon mode narrows the column to the rail instead: the panel fills the shell
	// (no slide), and the width rides the MODERATE tier (enter spring, its exit
	// tween one tier quicker), since the travel is short and the rows must land
	// exactly on the rail.
	let shellStyle: MotionStyle | undefined
	let panelStyle: MotionStyle | undefined
	let previousOpen = untrack(() => sb.open)
	let flipTimer: ReturnType<typeof setTimeout> | undefined
	let held = false
	const railCss = () => railWidthCss(props.variant, props.bordered ?? true)
	const state = createMemo(() => ({
		open: sb.open,
		width: sb.width,
		resizing: sb.isResizing,
		side: props.side,
		icon: iconMode(),
		rail: railCss(),
		mobile: sb.isMobile,
	}))
	const collapsedWidth = (icon: boolean, rail: string) =>
		icon ? (shell ? measureRail(shell, rail) : rail) : '0rem'
	const panelX = (open: boolean, icon: boolean, side: SidebarSide) =>
		open || icon ? '0%' : side === 'left' ? '-100%' : '100%'
	const transition = (
		open: boolean,
		resizing: boolean,
		flipped: boolean,
		icon: boolean,
		shown: boolean,
	) => {
		if (prefersReducedMotion()) return { duration: 0 }
		if (resizing)
			return flipped || held
				? open
					? resolveSpring(shell, 'moderate')
					: resolveExit(shell, 'moderate')
				: { duration: 0 }
		const tier = icon ? 'moderate' : 'slow'
		return shown ? resolveSpring(shell, tier) : resolveExit(shell, tier)
	}
	const apply = ({
		open,
		width,
		resizing,
		side,
		icon,
		rail,
		mobile,
	}: ReturnType<typeof state>) => {
		if (!shell) return
		const flipped = previousOpen !== open
		// Below the drawer breakpoint the rail also gives its width back, on the
		// same exit tween as the CSS dissolve (slow.exit = 160ms), so the inset
		// slides into the space instead of snapping when display:none lands.
		const shown = open && !mobile
		const move = transition(open, resizing, flipped, icon, shown)
		shellStyle?.set(
			{
				width: shown ? width : mobile ? '0rem' : collapsedWidth(icon, rail),
			},
			move,
		)
		panelStyle?.set({ x: panelX(open, icon, side) }, move)
		// FF's effect: the held spring is released when the drag ends.
		held = untrack(dragFlip)
		if (!resizing) setDragFlip(false)
		else if (flipped) {
			setDragFlip(true)
			clearTimeout(flipTimer)
			flipTimer = setTimeout(
				() => setDragFlip(false),
				exitFallbackMs(fluidSpring.moderate),
			)
		}
		previousOpen = open
	}
	const attachShell = motion((element: HTMLDivElement) => {
		shell = element
		shellStyle = createMotionStyle(element)
		const now = untrack(state)
		shellStyle.set(
			{ width: now.open ? now.width : collapsedWidth(now.icon, now.rail) },
			{ duration: 0 },
		)
		return () => {
			shellStyle?.stop()
			shellStyle = undefined
			shell = undefined
		}
	})
	const attachPanel = motion((element: HTMLDivElement) => {
		panelStyle = createMotionStyle(element)
		const now = untrack(state)
		panelStyle.set({ x: panelX(now.open, now.icon, now.side) }, { duration: 0 })
		return () => {
			panelStyle?.stop()
			panelStyle = undefined
		}
	})
	createEffect(state, apply, { defer: true })
	onSettled(() => () => clearTimeout(flipTimer))

	// The rows' rail layout. Collapsing switches it at once (labels fade while
	// the column narrows); expanding holds it until the width spring has made
	// room, so labels, badges and actions arrive on a full-width row instead of
	// squeezing out of a growing one.
	const railCollapsed = () => iconMode() && !sb.open
	const [railLayout, setRailLayout] = createSignal(untrack(railCollapsed))
	createEffect(railCollapsed, (collapsed) => {
		if (collapsed) {
			setRailLayout(true)
			return
		}
		if (!untrack(railLayout)) return
		if (prefersReducedMotion()) {
			setRailLayout(false)
			return
		}
		const id = setTimeout(
			() => setRailLayout(false),
			Math.round(resolveSpring(shell, 'moderate').duration * 1000),
		)
		return () => clearTimeout(id)
	})
	const rail: IconRailState = {
		get enabled() {
			return iconMode()
		},
		get collapsed() {
			return iconMode() && railLayout()
		},
		get side() {
			return props.side
		},
	}

	const initialWidth = untrack(() =>
		sb.open ? sb.width : iconMode() ? railCss() : '0rem',
	)
	// Members, not same-scope arrows: StyleX inlines the latter at build time.
	const view = {
		get clip() {
			return !(peekEnabled() || pinnedFromPeek())
		},
		get icon() {
			return iconMode()
		},
	}
	// False on the server and while hydrating, true after.
	const [hydrated, setHydrated] = createSignal(false)
	onSettled(() => {
		setHydrated(true)
	})
	const attrs = () =>
		stylex.attrs(
			shellMarker,
			s.shell,
			view.clip ? s.shellClip : s.shellPeek,
			props.side === 'right' && s.shellRight,
			props.variant === 'inset' && s.shellInset,
			// The fade joins after hydration: the server-rendered rail is there on
			// first paint and must not fade in with it.
			hydrated()
				? breakpointFade[sb.mobileBreakpoint]
				: breakpointHidden[sb.mobileBreakpoint],
			hydrated() && s.shellFade,
			!breakpointHidden[sb.mobileBreakpoint] && sb.isMobile && s.shellHidden,
			props.styles,
		)
	const panelAttrs = () =>
		stylex.attrs(
			s.panel,
			props.side === 'left' ? s.panelLeft : s.panelRight,
			props.variant === 'floating' && s.panelFloating,
			props.variant === 'inset' && s.panelInset,
			view.icon && s.panelFill,
		)
	const bodyAttrs = () =>
		stylex.attrs(
			s.body,
			props.variant === 'floating' && s.bodyFloating,
			props.variant === 'floating' &&
				surfaceStyleList({ level: floatingLevel, shadow: 3 }),
			props.variant === 'sidebar' &&
				(props.bordered ?? true) &&
				(props.side === 'left' ? s.borderRight : s.borderLeft),
		)
	// The user's pointer handlers run before the shell's peek-timer ones.
	const shellProps = composeProps(native, () => ({
		onPointerEnter:
			peekEnabled() && sb.peek === 'hover' ? sb.cancelPeekTimer : undefined,
		onPointerLeave:
			peekEnabled() && sb.peek === 'hover'
				? () => {
						if (!sb.isPeeking) sb.cancelPeekTimer()
					}
				: undefined,
	}))
	return (
		<div
			{...shellProps}
			ref={attachShell}
			data-slot="sidebar"
			data-collapsed={sb.open ? undefined : ''}
			data-collapsible={sb.open ? '' : (props.collapsible ?? 'offcanvas')}
			data-variant={props.variant}
			data-side={props.side}
			{...attrs()}
			class={joinClass(attrs().class, props.class)}
			// oxlint-disable-next-line glaze-stylex/no-conflicting-attrs -- sidebar sizes merge the spread's own style and the caller's explicitly
			style={`width:${initialWidth};${attrs().style ?? ''}${styleText(props.style)}`}
		>
			<IconRailContext value={rail}>
				<Show
					when={peekEnabled()}
					fallback={
						<div
							ref={attachPanel}
							{...panelAttrs()}
							// oxlint-disable-next-line glaze-stylex/no-conflicting-attrs -- sidebar sizes merge the spread's own style and the caller's explicitly
							style={`${iconMode() ? '' : `width:${sb.width};`}${panelAttrs().style ?? ''}`}
						>
							{/* Collapsed off the edge, the rows leave the tab order with the
							    panel: it is out of view, not gone. The icon rail stays
							    reachable. */}
							<div
								data-sidebar="sidebar"
								inert={!sb.open && !iconMode() ? true : undefined}
								{...bodyAttrs()}
							>
								<Show
									when={props.variant === 'floating'}
									fallback={props.children}
								>
									<SurfaceProvider value={floatingLevel}>
										{props.children}
									</SurfaceProvider>
								</Show>
							</div>
							<Show when={props.rail ?? true}>
								<SidebarRail
									tooltipOpen={props.railTooltipOpen}
									variant={props.variant}
								/>
							</Show>
						</div>
					}
				>
					<PeekOverlay
						side={props.side}
						variant={props.variant}
						level={floatingLevel}
					>
						{props.children}
					</PeekOverlay>
				</Show>
			</IconRailContext>
		</div>
	)
}

// The collapsed shell's reveal affordance and floating card. The card slides in
// from the edge on the moderate spring and out on its exit tween (reduced motion
// drops the slide); it stays mounted through the exit.
function PeekOverlay(props: {
	side: SidebarSide
	variant: SidebarVariant
	level: number
	children?: JSX.Element
}) {
	const sb = useSidebar()
	const level = untrack(() => props.level)
	const [mounted, setMounted] = createSignal(untrack(() => sb.isPeeking))
	let card: HTMLElement | undefined
	let controls: AnimationPlaybackControls | undefined
	let unmount: ReturnType<typeof setTimeout> | undefined
	const offscreen = createMemo(() => (props.side === 'left' ? '-108%' : '108%'))
	const attach = motion((element: HTMLDivElement) => {
		card = element
		// `initial`: off the edge, then `animate` to 0 as explicit keyframes; none
		// under reduced motion (`initial={false}`).
		if (!prefersReducedMotion())
			controls = animate(
				element,
				{ x: [untrack(offscreen), '0%'] },
				resolveSpring(element, 'moderate'),
			)
		return () => {
			controls?.stop()
			controls = undefined
			card = undefined
		}
	})
	createEffect(
		() => sb.isPeeking,
		(peeking) => {
			clearTimeout(unmount)
			if (peeking) {
				// A snapshot: mounting is this effect's own doing, it must not re-run.
				if (!untrack(mounted)) setMounted(true)
				else if (card) {
					controls?.stop()
					controls = animate(
						card,
						{ x: '0%' },
						prefersReducedMotion()
							? { duration: 0 }
							: resolveSpring(card, 'moderate'),
					)
				}
				return
			}
			if (!card) return
			const exit = prefersReducedMotion()
				? { duration: 0 }
				: resolveExit(card, 'moderate')
			controls?.stop()
			controls = animate(card, { x: untrack(offscreen) }, exit)
			unmount = setTimeout(() => setMounted(false), exitFallbackMs(exit))
		},
		{ defer: true },
	)
	onSettled(() => () => clearTimeout(unmount))
	const stripAttrs = () =>
		stylex.attrs(
			peekStripMarker,
			s.peekStrip,
			props.side === 'left' ? s.peekStripLeft : s.peekStripRight,
		)
	const lineAttrs = () =>
		stylex.attrs(
			s.peekLine,
			props.side === 'left' ? s.peekStripLeft : s.peekStripRight,
		)
	const cardAttrs = () =>
		stylex.attrs(
			s.peekCard,
			props.side === 'left'
				? props.variant === 'floating'
					? s.peekCardFloatingLeft
					: s.peekCardLeft
				: props.variant === 'floating'
					? s.peekCardFloatingRight
					: s.peekCardRight,
			surfaceStyleList({ level: props.level, shadow: 3 }),
		)
	return (
		<>
			{/* Edge strip: the collapsed sidebar's reveal affordance. A thin hairline
			    brightens on hover; hover mode peeks after a short intent delay, click
			    mode on press. */}
			<button
				type="button"
				aria-label="Peek sidebar"
				aria-expanded={sb.isPeeking ? 'true' : 'false'}
				{...stripAttrs()}
				onPointerEnter={
					sb.peek === 'hover'
						? (event) => {
								if (event.pointerType === 'mouse') sb.schedulePeek()
							}
						: undefined
				}
				onClick={() => {
					sb.cancelPeekTimer()
					sb.setIsPeeking(true)
				}}
			>
				<span aria-hidden="true" {...lineAttrs()} />
			</button>
			<Show when={mounted()}>
				<div
					ref={attach}
					data-sidebar="peek"
					{...cardAttrs()}
					// oxlint-disable-next-line glaze-stylex/no-conflicting-attrs -- sidebar sizes merge the spread's own style and the caller's explicitly
					style={`width:calc(${sb.width} - ${props.variant === 'floating' ? '1rem' : '0.5rem'});${cardAttrs().style ?? ''}`}
				>
					<SurfaceProvider value={level}>{props.children}</SurfaceProvider>
				</div>
			</Show>
		</>
	)
}

// ─── SidebarTrigger ──────────────────────────────────────────────────────────

/**
 * The sidebar's tooltips on Glaze's Tooltip parts, in the shape the sidebar
 * uses them: a pinned state (`forceOpen`: `true` open, `false` never, omitted
 * on hover), a function `render` for the trigger, an optional anchor (the
 * rail's tip follows the pointer down its edge).
 */
export function SidebarTip(props: {
	side: 'top' | 'right' | 'bottom' | 'left'
	sideOffset?: number
	content: JSX.Element
	shortcut?: string
	forceOpen?: boolean
	anchor?: { getBoundingClientRect: () => DOMRect }
	render: (trigger: Record<string, unknown>) => JSX.Element
}) {
	const [shown, setShown] = createSignal(false)
	return (
		<Tooltip
			shortcut={props.shortcut}
			open={props.forceOpen ?? shown()}
			disabled={props.forceOpen === false}
			onOpenChange={(open) => setShown(open)}
		>
			<TooltipTrigger
				render={(trigger: Record<string, unknown>) => props.render(trigger)}
			/>
			<TooltipContent
				side={props.side}
				sideOffset={props.sideOffset ?? 8}
				anchor={props.anchor}
			>
				{props.content}
			</TooltipContent>
		</Tooltip>
	)
}

/**
 * The tooltips always show the toggle keystroke, falling back to the side's
 * default key even when the provider's binding is disabled.
 */
function useShortcutKey() {
	const sb = useSidebar()
	return () =>
		sb.shortcut ??
		(sb.side === 'right'
			? SIDEBAR_KEYBOARD_SHORTCUT_RIGHT
			: SIDEBAR_KEYBOARD_SHORTCUT)
}

// Native attributes land on the toggle button.
type SidebarTriggerOwn = {
	/** Glyph of the toggle; defaults to a panel icon mirroring the sidebar's side. */
	icon?: IconComponent
	onClick?: (event: MouseEvent) => void
	'aria-label'?: string
	class?: string
	styles?: stylex.StyleXStyles
}
export type SidebarTriggerProps = Omit<
	JSX.ButtonHTMLAttributes<HTMLButtonElement>,
	keyof SidebarTriggerOwn | 'children' | 'ref'
> &
	SidebarTriggerOwn

/**
 * Ghost icon button calling toggleSidebar(). The icon mirrors the sidebar's
 * side, and its tooltip names the action with the toggle keystroke.
 */
export function SidebarTrigger(props: SidebarTriggerProps) {
	const sb = useSidebar()
	const native = omit(props, 'icon', 'onClick', 'aria-label', 'class', 'styles')
	const key = useShortcutKey()
	// With hover-peek enabled, the COLLAPSED trigger is a peek affordance too:
	// resting on it floats the rail out exactly like the edge strip, through the
	// same shared intent timer.
	const hoverPeek = () => sb.peek === 'hover' && !sb.isMobile && !sb.open
	const collapsed = () => (sb.isMobile ? !sb.openMobile : !sb.open)
	const Icon = dynamic(
		() => props.icon ?? (sb.side === 'right' ? IconPanelRight : IconPanelLeft),
	)
	return (
		<SidebarTip
			side="bottom"
			shortcut={key()}
			content={collapsed() ? 'Expand sidebar' : 'Collapse sidebar'}
			render={(trigger) => (
				<button
					type="button"
					{...composeProps(native, trigger, () => ({
						onPointerEnter: (event: PointerEvent) => {
							if (!hoverPeek() || event.pointerType !== 'mouse') return
							if (sb.isPeeking) sb.cancelPeekTimer()
							else sb.schedulePeek()
						},
						onPointerLeave: () => {
							// While PEEKED the shell's geometric watcher owns dismissal: this
							// leave only retires a pending intent timer.
							if (hoverPeek() && !sb.isPeeking) sb.cancelPeekTimer()
						},
					}))}
					data-sidebar="trigger"
					aria-label={props['aria-label'] ?? 'Toggle Sidebar'}
					{...button({ variant: 'ghost', iconOnly: true }, props.styles)}
					class={[
						button({ variant: 'ghost', iconOnly: true }, props.styles).class,
						props.class,
					]}
					onClick={(event: MouseEvent) => {
						props.onClick?.(event)
						sb.toggleSidebar()
					}}
				>
					<Icon {...buttonStyle().icon()} />
				</button>
			)}
		/>
	)
}

// ─── SidebarRail ─────────────────────────────────────────────────────────────

// Native attributes land on the rail's grab-strip button.
type SidebarRailOwn = {
	/** Pin the tooltip open/closed; `undefined` leaves it on hover. */
	tooltipOpen?: boolean
	/** The shell's variant: cards inset the hairline and fade it at the corners. */
	variant?: SidebarVariant
	class?: string
}
export type SidebarRailProps = Omit<
	JSX.ButtonHTMLAttributes<HTMLButtonElement>,
	keyof SidebarRailOwn | 'children' | 'ref'
> &
	SidebarRailOwn

/**
 * The grab strip on the sidebar's inner edge, rendered by default inside the
 * desktop shell: drag it to resize (clamped), click it to collapse, and its
 * tooltip explains both with the toggle keystroke. Hovering it brightens the
 * edge border.
 */
export function SidebarRail(props: SidebarRailProps) {
	const sb = useSidebar()
	const key = useShortcutKey()
	const native = omit(props, 'tooltipOpen', 'variant', 'class')
	let rail!: HTMLButtonElement
	let drag: {
		startX: number
		startWidth: number
		moved: boolean
		collapsed: boolean
	} | null = null
	const [dragging, setDragging] = createSignal(false)
	// The tip's anchor: the rail's edge at the pointer's height, read live.
	let pointerY: number | undefined
	const pointerAnchor = {
		getBoundingClientRect() {
			const box = rail?.getBoundingClientRect()
			if (!box) return new DOMRect()
			const y = pointerY ?? box.top + box.height / 2
			return new DOMRect(box.left, y, box.width, 0)
		},
	}

	const onPointerDown = (event: PointerEvent) => {
		// A handle that resizes must not start a native drag of the link beside it
		// (Chrome picks a draggable neighbour within its hysteresis, cancelling the
		// pointer) nor a text selection.
		event.preventDefault()
		const panel = rail.closest<HTMLElement>('[data-slot="sidebar"]')
		if (!panel) return
		drag = {
			startX: event.clientX,
			startWidth: panel.offsetWidth,
			moved: false,
			collapsed: false,
		}
		;(event.currentTarget as HTMLElement).setPointerCapture(event.pointerId)
	}
	const onPointerMove = (event: PointerEvent) => {
		pointerY = event.clientY
		if (!drag) return
		const dx = event.clientX - drag.startX
		if (!drag.moved && Math.abs(dx) < 4) return
		if (!drag.moved) {
			drag.moved = true
			setDragging(true)
			sb.setIsResizing(true)
		}
		const delta = sb.side === 'left' ? dx : -dx
		const raw = drag.startWidth + delta
		// Dragged well past the minimum, toward the edge: preview the collapse but
		// keep the drag session alive; pulling back past the threshold re-expands,
		// so an overshoot is not committed until release.
		if (raw < SIDEBAR_MIN_WIDTH - SIDEBAR_COLLAPSE_SLOP) {
			if (!drag.collapsed) {
				drag.collapsed = true
				sb.setWidth(`${SIDEBAR_MIN_WIDTH}px`)
				sb.setOpen(false)
			}
			return
		}
		if (drag.collapsed) {
			drag.collapsed = false
			sb.setOpen(true)
		}
		const next = Math.max(SIDEBAR_MIN_WIDTH, Math.min(SIDEBAR_MAX_WIDTH, raw))
		sb.setWidth(`${next}px`)
	}
	const onPointerUp = (event: PointerEvent) => {
		const gesture = drag
		drag = null
		;(event.currentTarget as HTMLElement).releasePointerCapture(event.pointerId)
		setDragging(false)
		sb.setIsResizing(false)
		// A press that never turned into a drag is the collapse click.
		if (gesture && !gesture.moved) sb.toggleSidebar()
	}
	// A cancelled pointer (touch interruption, capture loss) ends the drag where
	// it stands: no collapse-click, capture is already released.
	const onPointerCancel = () => {
		drag = null
		setDragging(false)
		sb.setIsResizing(false)
	}

	const view = {
		get floating() {
			return (props.variant ?? 'sidebar') === 'floating'
		},
		get card() {
			return (props.variant ?? 'sidebar') !== 'sidebar'
		},
	}
	const attrs = () =>
		stylex.attrs(
			railMarker,
			s.rail,
			sb.side === 'left' ? s.railLeft : s.railRight,
			view.floating &&
				(sb.side === 'left' ? s.railFloatingLeft : s.railFloatingRight),
		)
	const lineClass = () =>
		stylex.attrs(
			s.railLine,
			props.tooltipOpen && s.railLineOn,
			sb.side === 'left' ? s.railLineLeft : s.railLineRight,
			view.floating &&
				(sb.side === 'left' ? s.railLineFloatingLeft : s.railLineFloatingRight),
			view.card && s.railLineInset,
			view.card && s.railLineFade,
		).class
	return (
		<SidebarTip
			side={sb.side === 'left' ? 'right' : 'left'}
			sideOffset={8}
			// The tip follows the pointer down the rail (FF `followCursor="y"`).
			anchor={pointerAnchor}
			forceOpen={dragging() ? false : props.tooltipOpen}
			content={
				// The flex column escapes the tooltip surface's text-box trim, so BOTH
				// lines re-apply it and the gap alone carries the line rhythm.
				<span {...stylex.attrs(s.tipColumn)}>
					<span {...stylex.attrs(s.trim)}>
						<span {...stylex.attrs(s.semibold)}>Drag</span> to resize
					</span>
					<span {...stylex.attrs(s.tipRow)}>
						<span {...stylex.attrs(s.trim)}>
							<span {...stylex.attrs(s.semibold)}>Click</span> to{' '}
							{sb.open ? 'collapse' : 'expand'}
						</span>
						<TooltipShortcut shortcut={key()} {...tooltipStyle().shortcut()} />
					</span>
				</span>
			}
			render={(trigger) => (
				<button
					{...composeProps(native, trigger, () => ({
						onPointerDown,
						onPointerMove,
						onPointerUp,
						onPointerCancel,
					}))}
					ref={(element: HTMLButtonElement) => {
						rail = element
						const forward = (trigger as { ref?: (el: HTMLElement) => void }).ref
						forward?.(element)
					}}
					type="button"
					data-sidebar="rail"
					aria-label="Resize or collapse sidebar"
					tabindex={-1}
					{...attrs()}
					class={joinClass(attrs().class, props.class)}
				>
					<span class={lineClass()} data-rail-line />
				</button>
			)}
		/>
	)
}

// ─── SidebarInset ────────────────────────────────────────────────────────────

export type SidebarInsetProps = Omit<
	JSX.HTMLAttributes<HTMLElement>,
	'class' | 'children'
> & {
	class?: string
	styles?: stylex.StyleXStyles
	children?: JSX.Element
}

const insetCard = {
	640: s.insetCard640,
	768: s.insetCard768,
	1024: s.insetCard1024,
	1280: s.insetCard1280,
} as Record<number, stylex.StyleXStyles | undefined>

export function SidebarInset(props: SidebarInsetProps) {
	// Optional: an inset outside a provider is the plain main.
	const sb = useSidebar() as SidebarContextValue | undefined
	const native = omit(props, 'class', 'styles', 'children')
	// The inset card is a desktop frame: below the drawer breakpoint (where the
	// shell hides) the inset is the plain full-bleed main (#340).
	const attrs = () =>
		stylex.attrs(
			s.inset,
			sb && insetCard[sb.mobileBreakpoint],
			sb && !insetCard[sb.mobileBreakpoint] && sb.isMobile && s.insetPlain,
			props.styles,
		)
	return (
		<main
			{...native}
			data-slot="sidebar-inset"
			{...attrs()}
			class={joinClass(attrs().class, props.class)}
		>
			{props.children}
		</main>
	)
}

// ─── SidebarInput / Header / Footer / Separator ──────────────────────────────

export type SidebarInputProps = JSX.InputHTMLAttributes<HTMLInputElement> & {
	styles?: stylex.StyleXStyles
}

export function SidebarInput(props: SidebarInputProps) {
	const rail = useIconRail()
	const attrs = () =>
		stylex.attrs(s.input, rail.collapsed && s.railHidden, props.styles)
	return (
		<input
			data-sidebar="input"
			{...props}
			{...attrs()}
			class={joinClass(attrs().class, props.class as string | undefined)}
		/>
	)
}

export type SidebarSectionProps = Omit<
	JSX.HTMLAttributes<HTMLDivElement>,
	'class' | 'children'
> & {
	class?: string
	styles?: stylex.StyleXStyles
	children?: JSX.Element
}

export function SidebarHeader(props: SidebarSectionProps) {
	const native = omit(props, 'class', 'styles', 'children')
	const attrs = () => stylex.attrs(s.header, props.styles)
	return (
		<div
			{...native}
			data-sidebar="header"
			{...attrs()}
			class={joinClass(attrs().class, props.class)}
		>
			{props.children}
		</div>
	)
}

export function SidebarFooter(props: SidebarSectionProps) {
	const native = omit(props, 'class', 'styles', 'children')
	const attrs = () => stylex.attrs(s.footer, props.styles)
	return (
		<div
			{...native}
			data-sidebar="footer"
			{...attrs()}
			class={joinClass(attrs().class, props.class)}
		>
			{props.children}
		</div>
	)
}

export function SidebarSeparator(props: SidebarSectionProps) {
	const native = omit(props, 'class', 'styles', 'children')
	const attrs = () => stylex.attrs(s.separator, props.styles)
	return (
		<div
			{...native}
			data-sidebar="separator"
			role="separator"
			aria-orientation="horizontal"
			{...attrs()}
			class={joinClass(attrs().class, props.class)}
		/>
	)
}

// ─── SidebarGroup family ─────────────────────────────────────────────────────

type GroupState = {
	open: () => boolean
	toggle: () => void
	/**
	 * How many header action buttons overlay the label's right edge: the
	 * collapsible label pads itself so its chevron clears them.
	 */
	actionsCount: () => number
	registerAction: () => () => void
	/** Whether this group collapses; a plain group reads as no group. */
	readonly collapsible: boolean
	/**
	 * Whether the content shows: open, or forced open by the icon rail, whose
	 * hidden label could not reopen it.
	 */
	shown: () => boolean
}
const GroupContext = createContext<GroupState | null>(null)
/**
 * True inside a SidebarGroupActions cluster, where each action flows in the
 * row.
 */
const GroupActionsContext = createContext(false)

export type SidebarGroupProps = SidebarSectionProps & {
	/**
	 * Makes the group's SidebarGroupLabel a toggle that collapses its
	 * SidebarGroupContent: a group-level accordion. Put the label and its actions
	 * in a SidebarGroupHeader and everything that collapses in a
	 * SidebarGroupContent (Solid cannot read the children's order, as FF does).
	 * Uncontrolled by default; pass `open`/`onOpenChange` to control it.
	 */
	collapsible?: boolean
	open?: boolean
	defaultOpen?: boolean
	onOpenChange?: (open: boolean) => void
}

export function SidebarGroup(props: SidebarGroupProps) {
	const rail = useIconRail()
	const native = omit(
		props,
		'class',
		'styles',
		'children',
		'collapsible',
		'open',
		'defaultOpen',
		'onOpenChange',
	)
	const [uncontrolled, setUncontrolled] = createSignal(
		untrack(() => props.defaultOpen ?? true),
	)
	const open = createMemo(() => props.open ?? uncontrolled())
	const shown = createMemo(() => open() || rail.collapsed)
	const setOpen = (next: boolean) => {
		setUncontrolled(next)
		props.onOpenChange?.(next)
	}
	// Released in teardown (ownedWrite): see "Teardown writes" in docs/architecture.md.
	const [actions, setActions] = createSignal(0, { ownedWrite: true })
	const state: GroupState = {
		open,
		toggle: () => setOpen(!open()),
		actionsCount: actions,
		registerAction: () => {
			setActions((count) => count + 1)
			return () => setActions((count) => count - 1)
		},
		get collapsible() {
			return !!props.collapsible
		},
		shown,
	}
	const attrs = () => stylex.attrs(s.group, props.styles)
	// A collapsible group is UI SDK's Collapsible: its label is the trigger
	// (aria-expanded, aria-controls) and its content the panel, which animates
	// its measured height and unmounts while closed.
	return (
		<GroupContext value={state}>
			<Show
				when={props.collapsible}
				fallback={
					<div
						{...native}
						data-sidebar="group"
						{...attrs()}
						class={joinClass(attrs().class, props.class)}
					>
						{props.children}
					</div>
				}
			>
				<Collapsible
					{...(native as Record<string, unknown>)}
					open={shown()}
					onOpenChange={(next: boolean) => setOpen(next)}
					data-sidebar="group"
					{...attrs()}
					class={joinClass(attrs().class, props.class)}
				>
					{props.children}
				</Collapsible>
			</Show>
		</GroupContext>
	)
}

/**
 * The label and header actions of a collapsible group. Hovering anywhere on the
 * row (the overlaid action cluster included, which never :hovers the label
 * element itself) reveals the label's chevron.
 */
export function SidebarGroupHeader(props: SidebarSectionProps) {
	const native = omit(props, 'class', 'styles', 'children')
	return (
		<div
			{...native}
			{...stylex.attrs(headerMarker, s.headerRow, props.styles)}
			class={joinClass(
				stylex.attrs(headerMarker, s.headerRow, props.styles).class,
				props.class,
			)}
		>
			{props.children}
		</div>
	)
}

// Native attributes land on the label element: a div, or the toggle button of a
// collapsible group.
export type SidebarGroupLabelProps = SidebarSectionProps

export function SidebarGroupLabel(props: SidebarGroupLabelProps) {
	const context = useContext(GroupContext)
	const rail = useIconRail()
	const native = omit(props, 'class', 'styles', 'children')
	const plain = () =>
		stylex.attrs(s.label, rail.collapsed && s.railHidden, props.styles)
	const toggle = () =>
		stylex.attrs(
			s.label,
			s.labelToggle,
			rail.collapsed && s.railHidden,
			props.styles,
		)
	return (
		<Show
			when={context?.collapsible ? context : null}
			fallback={
				<div
					{...native}
					data-sidebar="group-label"
					{...plain()}
					class={joinClass(plain().class, props.class)}
				>
					{props.children}
				</div>
			}
		>
			{(g) => (
				<CollapsibleTrigger
					{...(native as JSX.ButtonHTMLAttributes<HTMLButtonElement>)}
					data-sidebar="group-label"
					// The action cluster overlays the label's right edge, so the label
					// pads past it: far enough that the hover-revealed chevron lands one
					// cluster gap (4px) to its left. Cluster width is 24px per action
					// plus 4px between them; add that gap again, less the 8px the
					// group's padding already gives back: 28n + 6.
					// oxlint-disable-next-line glaze-stylex/no-conflicting-attrs -- sidebar sizes merge the spread's own style and the caller's explicitly
					style={`${g().actionsCount() > 0 ? `--group-actions-pad:${g().actionsCount() * 28 + 6}px;` : ''}${toggle().style ?? ''}`}
					{...toggle()}
					class={joinClass(toggle().class, props.class)}
				>
					{props.children}
					{/* The chevron occupies an action-sized box, so it reads as one more
					    icon in the row. While open the whole box collapses to zero width
					    at rest so the label text keeps the full row; hover/focus (or an
					    open action popup) reveals it. Collapsed keeps it visible as the
					    reopen cue. */}
					<span
						{...stylex.attrs(
							s.chevronBox,
							g().open() ? s.chevronReveal : s.chevronShown,
						)}
					>
						<ChevronTurn open={g().open()} />
					</span>
				</CollapsibleTrigger>
			)}
		</Show>
	)
}

function ChevronTurn(props: { open: boolean }) {
	let style: MotionStyle | undefined
	let element: HTMLElement | undefined
	const open = createMemo(() => props.open)
	const attach = motion((node: HTMLSpanElement) => {
		element = node
		style = createMotionStyle(node)
		style.set({ rotate: open() ? 90 : 0 }, resolveSpring(node, 'fast'))
		return () => style?.stop()
	})
	createEffect(
		open,
		(open) => {
			style?.set({ rotate: open ? 90 : 0 }, resolveSpring(element, 'fast'))
		},
		{ defer: true },
	)
	return (
		<span ref={attach} {...stylex.attrs(s.chevronTurn)}>
			<IconChevronRight strokeWidth={1.5} {...stylex.attrs(s.chevronIcon)} />
		</span>
	)
}

type SidebarGroupActionOwn = {
	/** Glyph of the action. */
	icon?: IconComponent
	'aria-label'?: string
	onClick?: (event: MouseEvent) => void
	class?: string
	styles?: stylex.StyleXStyles
	children?: JSX.Element
}
export type SidebarGroupActionProps = Omit<
	JSX.ButtonHTMLAttributes<HTMLButtonElement>,
	keyof SidebarGroupActionOwn
> &
	SidebarGroupActionOwn

export function SidebarGroupAction(props: SidebarGroupActionProps) {
	const native = omit(
		props,
		'icon',
		'aria-label',
		'onClick',
		'class',
		'styles',
		'children',
	)
	const inCluster = useContext(GroupActionsContext)
	const group = useContext(GroupContext)
	const rail = useIconRail()
	onSettled(() => {
		return group?.registerAction()
	})
	const attrs = () =>
		stylex.attrs(
			groupActionMarker,
			s.groupAction,
			inCluster ? s.groupActionCluster : s.groupActionAbsolute,
			rail.collapsed && s.railHidden,
			props.styles,
		)
	const Icon = dynamic(() => props.icon)
	return (
		<button
			type="button"
			{...native}
			data-sidebar="group-action"
			aria-label={props['aria-label']}
			onClick={(event: MouseEvent) => props.onClick?.(event)}
			{...attrs()}
			class={joinClass(attrs().class, props.class)}
		>
			<Show when={props.icon} fallback={props.children}>
				<Icon strokeWidth={1.5} {...stylex.attrs(s.actionIcon)} />
			</Show>
		</button>
	)
}

/**
 * Header action cluster: 1–3 SidebarGroupActions laid out in a row over the
 * group label's right edge. Use instead of a lone SidebarGroupAction when a
 * section needs several controls.
 */
export function SidebarGroupActions(props: SidebarSectionProps) {
	const rail = useIconRail()
	const native = omit(props, 'class', 'styles', 'children')
	const attrs = () =>
		stylex.attrs(s.groupActions, rail.collapsed && s.railHidden, props.styles)
	return (
		<div
			{...native}
			data-sidebar="group-actions"
			{...attrs()}
			class={joinClass(attrs().class, props.class)}
		>
			<GroupActionsContext value={true}>{props.children}</GroupActionsContext>
		</div>
	)
}

/**
 * The group's content. In a collapsible group it rides the measured-height
 * collapse; otherwise it is a plain block.
 */
export function SidebarGroupContent(props: SidebarSectionProps) {
	const context = useContext(GroupContext)
	const native = omit(props, 'class', 'styles', 'children')
	const attrs = () => stylex.attrs(s.groupContent, props.styles)
	const block = () => (
		<div
			{...native}
			data-sidebar="group-content"
			{...attrs()}
			class={joinClass(attrs().class, props.class)}
		>
			{props.children}
		</div>
	)
	return (
		<Show when={context?.collapsible} fallback={block()}>
			<CollapsiblePanel {...stylex.attrs(s.groupPanel)}>
				{block()}
			</CollapsiblePanel>
		</Show>
	)
}
