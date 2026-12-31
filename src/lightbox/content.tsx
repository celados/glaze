import type { JSX } from '@solidjs/web'

import { createEffect, omit, Show } from 'solid-js'

import { createContentKeyboard } from './content-keyboard'
import { useLightboxContext } from './context'
import { LightboxContentDataAttributes } from './lightbox-data-attributes'
import { createNativePinchGuard } from './native-pinch-guard'
import { callHandler, callUserRef, OnUnmount, styleObject } from './part-utils'
import { useLightboxPortalContext } from './portal'
import { createPullToDismiss } from './pull-to-dismiss'
import { ref } from './ref'
import { createTouchScrollContainment } from './touch-scroll-containment'
import { createWheelPaging } from './wheel-paging'

const TABBABLE_SELECTOR = [
	'a[href]',
	'area[href]',
	'input:not([disabled]):not([type="hidden"])',
	'select:not([disabled])',
	'textarea:not([disabled])',
	'button:not([disabled])',
	'[tabindex]:not([tabindex="-1"])',
].join(',')

// Controls that refuse focus: disabled (incl. via a disabled `<fieldset>`),
// hidden, or inside an `inert` (inactive) item. A guard handing off to one
// would leave focus stuck on the guard.
function canTakeFocus(el: HTMLElement): boolean {
	if (el.matches(':disabled') || el.closest('[inert]')) return false
	if (typeof el.checkVisibility === 'function') {
		// `checkVisibilityCSS` is the pre-2024 name of `visibilityProperty`
		// (Chrome 105-120, Firefox 106-124).
		return el.checkVisibility({
			visibilityProperty: true,
			checkVisibilityCSS: true,
		})
	}
	const visibility = getComputedStyle(el).visibility
	if (visibility === 'hidden' || visibility === 'collapse') return false
	for (let node: Element | null = el; node; node = node.parentElement) {
		if (getComputedStyle(node).display === 'none') return false
	}
	return true
}

function getTabbableElements(container: HTMLElement): HTMLElement[] {
	return Array.from(
		container.querySelectorAll<HTMLElement>(TABBABLE_SELECTOR),
	).filter(
		(el) =>
			!el.hasAttribute('data-focus-guard') &&
			// The selector matches natively focusable elements even when they opt
			// out with `tabindex="-1"` (roving-tabindex thumbnails, for one).
			el.tabIndex >= 0 &&
			canTakeFocus(el),
	)
}

/** Focus ejected to `<body>` when a slide goes inert: not a portaled overlay. */
function isStrandedFocus(node: Element | null | undefined): boolean {
	return !node || node === document.body || node === document.documentElement
}

const focusGuardStyle: JSX.CSSProperties = {
	position: 'fixed',
	overflow: 'hidden',
	width: '1px',
	height: '1px',
	top: '0',
	'inset-inline-start': '0',
	padding: '0',
	border: '0',
	'clip-path': 'inset(50%)',
	'white-space': 'nowrap',
}

type LightboxContentProps = JSX.IntrinsicElements['div'] & {
	/** Dialog contents (close, slides/items, chrome). */
	children?: JSX.Element
	/**
	 * Enable pull-to-close on touch and trackpad (a mouse wheel pages through
	 * `LightboxSlides` instead, whatever this is set to). Starts from anywhere in
	 * Stage (or Content when Stage is omitted), except interactive controls.
	 * Publishes `data-pulling`, `data-pull-snapping`, `data-pull-dismissing`, and
	 * `--lightbox-pull-progress` while active.
	 * @default true
	 */
	pullToClose?: boolean
}

/**
 * The dialog: `role="dialog"`, focus trap, initial focus, Escape / background
 * click close, keyboard navigation and pull-to-close. Render it inside
 * `LightboxPortal`; Content itself does not portal.
 */
function LightboxContent(props: LightboxContentProps): JSX.Element {
	const ctx = useLightboxContext()
	const portal = useLightboxPortalContext()
	const others = omit(
		props,
		'children',
		'pullToClose',
		'style',
		'ref',
		'onKeyDown',
		'onPointerDown',
		'onClick',
	)

	// Present while open/animating, or parked closed when Portal.keepMounted.
	const present = () => ctx.mounted() || portal.keepMounted()
	const parked = () => portal.keepMounted() && !ctx.mounted()

	const contentRef = ref<HTMLDivElement | null>(null)

	// Focus the content element once revealed so keyboard events work
	// immediately. Held off during the VT pre-mount phase (`preparing`) so we
	// don't move focus (and possibly scroll) while the viewer is still hidden;
	// it fires when `preparing` flips false at reveal.
	//
	// `preventScroll: true` matters for perf: the content is `position: fixed`
	// covering the viewport, so it's already fully visible, but a default
	// `focus()` still runs the browser's "scroll focused element into view"
	// pass, which forces a synchronous whole-page layout inside the reveal
	// commit. Skipping it removes that forced reflow with no behavioral change.
	createEffect(
		() => ctx.mounted() && !ctx.preparing(),
		(shouldFocus) => {
			if (shouldFocus) {
				contentRef.current?.focus({ preventScroll: true })
			}
		},
	)

	// Focus containment (canonical modal focus trap, completing the Tab guards
	// below). Slides are non-focusable, so normal usage never strands focus.
	// But a consumer may place a focusable control inside a slide; when that
	// slide deactivates it becomes `inert` and the browser ejects focus to
	// `<body>`. If focus lands on `<body>`, pull it back so keyboard control
	// can never be lost.
	//
	// Portaled overlays opened from inside the dialog (menus, popovers, ...)
	// live outside this element's DOM subtree: allow focus to stay there so
	// their own dismiss handlers (Escape) run first.
	createEffect(
		() => ctx.mounted(),
		(mounted) => {
			if (!mounted) return
			const el = contentRef.current
			if (!el) return
			const handleFocusOut = (event: FocusEvent) => {
				// Latest `open` so we never fight a legitimate focus move that
				// happens while closing.
				if (!ctx.open()) return
				const next = event.relatedTarget as Element | null
				if (next && el.contains(next)) return
				if (next && !isStrandedFocus(next)) return
				queueMicrotask(() => {
					if (!ctx.open()) return
					const active = document.activeElement
					if (active && el.contains(active)) return
					if (active && !isStrandedFocus(active)) return
					el.focus({ preventScroll: true })
				})
			}
			el.addEventListener('focusout', handleFocusOut)
			return () => el.removeEventListener('focusout', handleFocusOut)
		},
	)

	// NOTE: the document scroll lock lives in the Root (not here). During VT
	// close Content stays mounted (paint-suppressed via `preparing`) until
	// `finished`, but `open` is already false: a lock tied to Content would
	// release too early.

	createNativePinchGuard(() => ctx.mounted())

	// Pull-to-dismiss: drag the image vertically to close the lightbox. The
	// active slide's live zoom level comes from the Root-owned bridge. Pull is
	// a touch gesture: restore focus to the trigger without a focus ring (the
	// user never used the keyboard).
	createPullToDismiss({
		// Opening edge resets stale dismiss state (`data-pull-dismissing`, pull
		// progress vars) when a reopen lands while Content stayed mounted
		// through an interrupted close (Android VT close hold).
		open: () => ctx.open(),
		contentRef,
		// Backdrop is provided by the optional `LightboxBackdrop`. When the
		// consumer doesn't render one, `backdropElementRef.current` stays null
		// and the gesture skips backdrop updates.
		backdropRef: ctx.backdropElementRef,
		// The active slide element, tracked in context (Item sets it on activate).
		activeItemRef: ctx.activeItemElementRef,
		// Stage `morphRef` (shared capture dest) pulls as one unit so carousels
		// don't have to unclip / hide neighbors during the drag.
		destinationMorphElementRef: ctx.destinationMorphElementRef,
		// Optional Stage scopes touch + wheel pull to the media pane; null -> Content.
		stageRef: ctx.stageElementRef,
		getZoom: () => ctx.activeZoomRef.current?.getZoom() ?? 1,
		onClose: () => ctx.setOpen(false, { focusVisible: false }),
		// Suppress the pull gesture while a Slides swipe/fling is running.
		isScrollingRef: ctx.navigationLockedRef,
		slidesViewportRef: ctx.slidesViewportRef,
		disabled: () => !(props.pullToClose ?? true) || !ctx.mounted(),
	})

	createWheelPaging({
		contentRef,
		stageRef: ctx.stageElementRef,
		slidesViewportRef: ctx.slidesViewportRef,
		slidesGeometryRef: ctx.slidesGeometryRef,
		navigationLockedRef: ctx.navigationLockedRef,
		getZoom: () => ctx.activeZoomRef.current?.getZoom() ?? 1,
		dir: () => ctx.dir(),
		disabled: () => !ctx.mounted(),
	})

	// Vertical touch drags that start on interactive chrome (Close / Prev /
	// Next / links / `[data-ramka-no-pull]`) are ignored by the pull gesture
	// above, so nothing canceled their moves, and on iOS Safari a vertical pan
	// with no scrollable ancestor is handed to the browser UI, expanding the
	// collapsed address bar over the open viewer. This containment layer cancels
	// exactly those drags (inner scroll containers and horizontal gestures stay
	// native). The backdrop scrim gets the same treatment for skins where
	// Content doesn't cover the whole viewport.
	createTouchScrollContainment({
		hostRef: contentRef,
		disabled: () => !ctx.mounted(),
	})
	createTouchScrollContainment({
		hostRef: ctx.backdropElementRef,
		disabled: () => !ctx.mounted(),
	})

	const keyboard = createContentKeyboard({
		mounted: () => ctx.mounted(),
		contentRef,
		setOpen: ctx.setOpen,
		activeZoomRef: ctx.activeZoomRef,
		stageElementRef: ctx.stageElementRef,
		itemCount: () => ctx.itemCount(),
		loop: () => ctx.loop(),
		activeIndex: () => ctx.activeIndex(),
		navigate: ctx.navigate,
		dir: () => ctx.dir(),
		isScrollingRef: ctx.navigationLockedRef,
	})

	const handleKeyDown = (
		event: KeyboardEvent & { currentTarget: HTMLDivElement },
	) => {
		callHandler(props.onKeyDown, event)
		keyboard(event)
	}

	// Click on the content container itself (not children) closes the lightbox,
	// matching native <dialog> backdrop click behavior. A visible scrim is
	// provided by the optional `LightboxBackdrop`, which also closes on click.
	//
	// Require the press to *start* on the scrim too. Browsers retarget `click`
	// to the nearest common ancestor of mousedown/mouseup, so a drag from the
	// image onto chrome (caption, strip, sidebar, ...) fires `click` on Content
	// with target === currentTarget and would otherwise false-dismiss.
	let dismissPressOnScrim = false
	const handlePointerDown = (
		event: PointerEvent & { currentTarget: HTMLDivElement },
	) => {
		callHandler(props.onPointerDown, event)
		dismissPressOnScrim = event.target === event.currentTarget
	}
	const handleClick = (
		event: MouseEvent & { currentTarget: HTMLDivElement },
	) => {
		callHandler(props.onClick, event)
		if (!ctx.mounted()) return
		const startedOnScrim = dismissPressOnScrim
		dismissPressOnScrim = false
		if (startedOnScrim && event.target === event.currentTarget) {
			// Background (scrim) click is a pointer interaction: no focus ring.
			ctx.setOpen(false, { focusVisible: false })
		}
	}

	// Focus guard handlers: redirect Tab past the edges back into the content.
	// Before-guard: user Shift+Tabbed past the first element, focus the last.
	// After-guard: user Tabbed past the last element, focus the first.
	const handleBeforeGuardFocus = () => {
		const el = contentRef.current
		if (!el) return
		const tabbables = getTabbableElements(el)
		const target = tabbables[tabbables.length - 1] ?? el
		target.focus()
	}
	const handleAfterGuardFocus = () => {
		const el = contentRef.current
		if (!el) return
		const tabbables = getTabbableElements(el)
		const target = tabbables[0] ?? el
		target.focus()
	}

	// Establish a scroll-containment boundary. `overflow: hidden` makes the
	// content a scroll container that is permanently at its scroll boundary,
	// the prerequisite for `overscroll-behavior: contain` to take effect. Together
	// they stop wheel/touch scroll (and the macOS trackpad momentum tail latched
	// to this container) from chaining out to the page, including after the
	// lightbox closes. Consumers can still override via the `style` prop.
	//
	// While `preparing` (VT open pre-mount / VT close hold) or parked closed
	// with keepMounted, force `visibility: hidden` (+ pointer-events none when
	// parked) so the node can stay mounted without painting or intercepting
	// input. Pull/zoom chrome vars are written imperatively; Solid's style
	// diffing only touches keys it applied, so they survive updates.
	const dialogStyle = (): JSX.CSSProperties => ({
		overflow: 'hidden',
		'overscroll-behavior': 'contain',
		// Prevent accidental text selection when performing touch gestures.
		// Consumers mark selectable elements explicitly.
		'user-select': 'none',
		'-webkit-user-select': 'none',
		...styleObject(props.style),
		...(ctx.preparing() || parked() ? { visibility: 'hidden' } : null),
		...(parked() ? { 'pointer-events': 'none' } : null),
	})

	return (
		<Show when={present()}>
			{/* Focus guards deliberately carry no `aria-hidden`: a focusable element
			    inside an aria-hidden node violates ARIA (axe's aria-hidden-focus,
			    WCAG 4.1.2). An empty span exposes nothing to the reading order
			    anyway, and focus never rests here (onFocus redirects synchronously). */}
			<OnUnmount
				run={() => {
					const node = contentRef.current
					contentRef.current = null
					if (ctx.dialogElementRef.current === node)
						ctx.dialogElementRef.current = null
				}}
			/>
			<Show when={!parked()}>
				<span
					tabindex={0}
					data-focus-guard=""
					style={focusGuardStyle}
					onFocus={handleBeforeGuardFocus}
				/>
			</Show>
			<div
				ref={(node) => {
					contentRef.current = node
					ctx.dialogElementRef.current = node
					callUserRef(props.ref, node)
				}}
				role="dialog"
				// Stable id so `LightboxTrigger` can point `aria-controls` at this
				// dialog (Base UI Dialog pattern). A consumer `id` wins via the spread;
				// the Trigger derives the same default from `baseId`.
				id={`${ctx.baseId}-content`}
				aria-modal={parked() ? undefined : 'true'}
				aria-hidden={parked() ? 'true' : undefined}
				// Parked keepMounted content must not steal clicks/focus from the page.
				inert={parked() ? true : undefined}
				tabindex={parked() ? undefined : -1}
				{...others}
				{...{ [LightboxContentDataAttributes.content]: '' }}
				{...{
					[LightboxContentDataAttributes.open]: ctx.open() ? '' : undefined,
				}}
				{...{
					[LightboxContentDataAttributes.closed]: ctx.open() ? undefined : '',
				}}
				style={dialogStyle()}
				onKeyDown={handleKeyDown}
				onPointerDown={handlePointerDown}
				onClick={handleClick}
			>
				{props.children}
			</div>
			<Show when={!parked()}>
				<span
					tabindex={0}
					data-focus-guard=""
					style={focusGuardStyle}
					onFocus={handleAfterGuardFocus}
				/>
			</Show>
		</Show>
	)
}

export { LightboxContent }
export type { LightboxContentProps }
