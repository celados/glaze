import type { JSX } from '@solidjs/web'

import {
	createContext,
	createEffect,
	omit,
	onCleanup,
	useContext,
	type Accessor,
} from 'solid-js'

import { useLightboxContext } from './context'
import { isFirefox } from './is-firefox'
import { LightboxSlidesDataAttributes } from './lightbox-data-attributes'
import { readInlineScroll, writeInlineScroll } from './lightbox-direction'
import {
	measureSlidesGeometry,
	slideIndexFromInlinePosition,
	slideInlinePositionForIndex,
	slidesGeometryEqual,
	SLIDE_SELECTOR,
} from './lightbox-slides-geometry'

/**
 * `LightboxSlides`: a dedicated, lightbox-only horizontal snap scroller.
 *
 * One axis, center snap, mandatory snap, `scroll-snap-stop: always` (a fling
 * advances at most one slide, iOS-Photos style). Slides are usually one
 * viewport wide; they may be content-sized as long as snap offsets are
 * measurable.
 *
 * Index sync uses offset geometry (`offsetLeft` / `offsetWidth`), reliable
 * inside a `<dialog>`/portal on mobile Safari:
 *
 *   offsets[i] = inlineStart(slide_i) + width_i/2 - clientWidth/2
 *   index      = nearest offsets[i] to the inline scroll position
 *
 * Positions are inline (distance from the inline-start edge), so index order
 * and position order agree in both reading directions; `lightbox-direction.ts`
 * converts to and from physical `scrollLeft`, which runs negative under RTL.
 *
 * ## Eventual-scroll-position authority
 *
 * - Swipe -> marker. A user scroll drives `activeIndex` (`scroll` source) from
 *   the derived index and locks discrete navigation while it is in flight
 *   (`navigationLockedRef`): a compositor fling cannot be cancelled from JS, so
 *   thumbnail/keyboard/button navigation that lands mid-scroll is dropped
 *   upstream until the scroll settles. The lock clears on `scrollend` (with a
 *   `SCROLL_IDLE_MS` fallback in engines without a reliable one, or after a
 *   trackpad pinch aborts the swipe), and the marker is reconciled to the
 *   resting position.
 * - Marker -> scroll. Discrete navigation only runs while the scroller is at
 *   rest, so `scrollToIndex` is a plain instant jump to the slide's exact snap
 *   offset (snap briefly off so `scroll-snap-stop: always` can't intercept it).
 */

/** How many neighbors of the active item keep their Item contents mounted. */
const LightboxSlidesPreloadContext = createContext<Accessor<number>>(
	() => Number.POSITIVE_INFINITY,
)

/** The enclosing Slides' `preload` as an accessor (infinite outside Slides). */
export function useSlidesPreload(): Accessor<number> {
	return useContext(LightboxSlidesPreloadContext)
}

export interface LightboxSlidesProps extends Omit<
	JSX.HTMLAttributes<HTMLDivElement>,
	'ref' | 'style'
> {
	ref?: (el: HTMLDivElement) => void
	style?: JSX.CSSProperties
	/**
	 * How many slides on each side of the active one keep their `LightboxItem`
	 * content mounted. Slide boxes are always present (so scroll extent is
	 * correct); only their content is preload-gated. `1` keeps the neighbours you
	 * can swipe to ready.
	 * @default 1
	 */
	preload?: number
}

/**
 * Quiet gap (ms without a scroll event) after which a user scroll counts as
 * finished, used only in engines without a reliable `scrollend` (Safari < 17.4
 * has none; Gecko advertises it but often never fires it after a wheel scroll
 * settles through snap). Must not run alongside a reliable `scrollend`: a
 * trackpad swipe that turns vertical stops producing `scroll` events while the
 * gesture is still down, and unlocking on that gap lets pull-to-dismiss start
 * mid-swipe.
 */
const SCROLL_IDLE_MS = 140

/**
 * Safari half-decoded-tile fix is only needed after a jump settles. During
 * rapid marker changes (thumbnail-strip scrub, key repeat) a synchronous
 * visibility toggle per jump forces layout every frame: debounce to the last.
 */
const REPAINT_IDLE_MS = 120

/** Must match the slides viewport `scroll-snap-type`. */
const SLIDES_SCROLL_SNAP_TYPE = 'x mandatory'

function slideElementAt(
	viewport: HTMLElement,
	index: number,
): HTMLElement | null {
	return viewport.querySelectorAll<HTMLElement>(SLIDE_SELECTOR)[index] ?? null
}

function clamp(value: number, min: number, max: number): number {
	return value < min ? min : value > max ? max : value
}

export function LightboxSlides(props: LightboxSlidesProps) {
	const ctx = useLightboxContext()
	const others = omit(props, 'ref', 'style', 'preload', 'children')
	const preload = () => props.preload ?? 1

	let viewport: HTMLDivElement | null = null
	const geometryRef = ctx.slidesGeometryRef
	const navigationLockedRef = ctx.navigationLockedRef
	// True while our own programmatic jump is settling (including the follow-up
	// frame that restores scroll-snap). Scroll events in this window must not
	// lock navigation: snap restore often emits a second scroll after the exact
	// `scrollLeft` set, and mistaking that for a user fling drops the next
	// thumbnail/keyboard update.
	let programmatic = false
	let jumpTarget = 0
	/** Bumps on every `scrollToIndex` so superseded rAF tails no-op. */
	let jumpGen = 0
	/**
	 * Nested `scrollToIndex` calls (resize storms) briefly set
	 * `scrollSnapType: none`. Depth-count restores so a superseded rAF cannot
	 * leave snap stuck at `none` after capturing the in-flight value.
	 */
	let snapSuppressDepth = 0
	/**
	 * True while a viewport resize is re-snapping to `activeIndex`. Mid-resize
	 * `scrollLeft` is stale px (slides are % width): must not be read as a user
	 * swipe or the active item jumps.
	 */
	let resizing = false
	/**
	 * Viewport client size when the geometry was last measured. A size that no
	 * longer matches means the geometry may describe a layout that is gone (see
	 * `refitIfResized`). A matching size proves nothing: content-sized slides
	 * can change width while the viewport keeps its size.
	 */
	let measuredSize = { width: 0, height: 0 }
	/** Bumps on every resize pass so superseded re-snap rAF tails no-op. */
	let resizeGen = 0
	let repaintTimer = 0
	// Scroll-idle fallback that clears the lock in browsers without `scrollend`,
	// and after a trackpad pinch interrupts an in-flight swipe.
	let idleTimer = 0
	/**
	 * True when a trackpad pinch landed while the user-fling lock was held. Pinch
	 * reclassifies the gesture and often aborts the swipe without `scrollend`,
	 * which would freeze pull/pinch/thumbs until the next real swipe. While set,
	 * the idle fallback runs even in `scrollend` engines.
	 */
	let pinchInterrupted = false
	/**
	 * True from the moment the last finger lifts while the user-fling lock is
	 * held with a real scroll seen, until the scroll settles. iOS Safari's
	 * `scrollend` can be dropped when a rubber-band bounce-back overlaps a touch
	 * that doesn't itself scroll: no `scrollend` ever comes and the lock froze
	 * pull/pinch/thumbs. While set, the idle fallback runs even in `scrollend`
	 * engines. Safe: all fingers are up, so further scroll events are pure
	 * momentum and a quiet gap after them IS a settle. Cleared when the next
	 * touch sequence starts.
	 */
	let touchLiftedWhileLocked = false

	const indexFromScroll = (el: HTMLElement): number =>
		slideIndexFromInlinePosition(
			readInlineScroll(el, ctx.dir()),
			geometryRef.current,
		)

	// Force WebKit to re-rasterize a slide's tile (a synchronous visibility
	// toggle with a reflow between: no frame ever paints it hidden, so it can't
	// flicker). Fixes the half-decoded image Safari leaves after a long jump.
	const repaintSlide = (index: number) => {
		if (!viewport) return
		const slide = slideElementAt(viewport, index)
		if (!slide) return
		const previous = slide.style.visibility
		slide.style.visibility = 'hidden'
		void slide.offsetWidth
		slide.style.visibility = previous
	}

	// Jump to a slide's exact snap offset. Only ever runs while the scroller is
	// at rest (a user scroll locks discrete navigation upstream), so there is
	// never a fling to fight. Snap is momentarily disabled so
	// `scroll-snap-stop: always` can't intercept the exact set; the follow-up
	// frame restores it and re-asserts the offset. Safari tile repaint runs only
	// after jumps go idle.
	//
	// Never save/restore `scrollSnapType` from the live inline style: overlapping
	// jumps (resize storms) would capture `none` and stick snap off when a
	// superseded rAF returns early. Depth-count + constant restore only.
	const scrollToIndex = (index: number) => {
		const el = viewport
		if (!el) return
		const dir = ctx.dir()
		// `max` is the largest inline position, which is direction-agnostic: the
		// physical range is `[0, max]` in LTR and `[-max, 0]` in RTL.
		const max = el.scrollWidth - el.clientWidth
		const target = clamp(
			slideInlinePositionForIndex(index, geometryRef.current),
			0,
			max > 0 ? max : 0,
		)
		if (Math.abs(readInlineScroll(el, dir) - target) < 1) {
			return
		}

		programmatic = true
		jumpTarget = target
		const gen = (jumpGen += 1)

		if (snapSuppressDepth === 0) {
			el.style.scrollSnapType = 'none'
		}
		snapSuppressDepth += 1

		writeInlineScroll(el, dir, target)
		requestAnimationFrame(() => {
			const vp = viewport
			// Always release our suppress slot, even when this jump was superseded,
			// so snap cannot stick at `none`.
			snapSuppressDepth = Math.max(0, snapSuppressDepth - 1)
			if (vp && snapSuppressDepth === 0) {
				vp.style.scrollSnapType = SLIDES_SCROLL_SNAP_TYPE
			}
			if (!vp || gen !== jumpGen) return
			if (Math.abs(readInlineScroll(vp, dir) - target) >= 1) {
				// Keep the programmatic window open through the restore write so its
				// scroll event can't take the user-fling lock.
				programmatic = true
				jumpTarget = target
				writeInlineScroll(vp, dir, target)
			}
			requestAnimationFrame(() => {
				if (gen !== jumpGen) return
				programmatic = false
				window.clearTimeout(repaintTimer)
				repaintTimer = window.setTimeout(() => {
					if (gen !== jumpGen) return
					repaintSlide(index)
				}, REPAINT_IDLE_MS)
			})
		})
	}

	const measure = (el: HTMLElement) => {
		measuredSize = { width: el.clientWidth, height: el.clientHeight }
		geometryRef.current = measureSlidesGeometry(el, ctx.dir())
	}

	// Re-measure after a viewport resize and, when the slides moved, re-pin the
	// active slide so it stays centered (a fractional scrollLeft would otherwise
	// drift, and the stale one would read as another slide). Runs from the
	// ResizeObserver, and from the scroll handlers through `refitIfResized` when
	// they see the resize first.
	//
	// ResizeObserver fires an initial callback on `observe()` with the current
	// size. We already measured the same values on mount, so re-centering from
	// that callback would be a redundant scroll write during the open commit.
	// Only re-center when geometry actually changed.
	const refit = () => {
		const el = viewport
		if (!el) return
		const prev = geometryRef.current
		measure(el)
		if (prev && slidesGeometryEqual(prev, geometryRef.current)) return

		// Hold scroll->index updates: layout leaves scrollLeft in stale px while
		// slide widths (% / cqw) change, so nearest-index math picks the wrong
		// slide until we re-snap. We always pin `activeIndex` and ignore
		// mid-resize scroll echoes.
		const gen = (resizeGen += 1)
		resizing = true
		pinchInterrupted = false
		touchLiftedWhileLocked = false
		navigationLockedRef.current = false
		window.clearTimeout(idleTimer)
		idleTimer = 0

		ctx.notifySlidesViewport()
		scrollToIndex(ctx.activeIndex())

		requestAnimationFrame(() => {
			requestAnimationFrame(() => {
				if (gen !== resizeGen) return
				// Second pin after UA snap-after-layout / anchoring has settled.
				scrollToIndex(ctx.activeIndex())
				resizing = false
			})
		})
	}

	// A window resize lays the slides out again, and the browser scrolls to keep
	// the snapped slide in place. In Chromium, Safari and Firefox that scroll and
	// its `scrollend` can reach the scroll handlers before the ResizeObserver
	// callback, while the geometry still describes the old layout and the new
	// position reads as another slide. Each scroll entry point calls this first:
	// when the viewport size no longer matches the last measurement it runs the
	// observer's `refit` early, and the observer's later pass finds nothing changed.
	const refitIfResized = () => {
		const el = viewport
		if (!el) return
		if (
			el.clientWidth !== measuredSize.width ||
			el.clientHeight !== measuredSize.height
		) {
			refit()
		}
	}

	// Measure on mount / item-count change, and refit on viewport resize.
	createEffect(
		() => [ctx.itemCount(), ctx.dir()] as const,
		() => {
			const el = viewport
			if (!el) return
			measure(el)
			ctx.notifySlidesViewport()

			const observer = new ResizeObserver(refit)
			observer.observe(el)
			return () => observer.disconnect()
		},
	)

	// Drive scroll position from the active index. Skip when the viewport is
	// already showing it (our own swipe-derived updates, which must not
	// re-trigger a jump and fight momentum).
	createEffect(
		() => [ctx.activeIndex(), ctx.dir()] as const,
		([activeIndex]) => {
			const el = viewport
			if (!el) return
			const derived = indexFromScroll(el)
			if (derived !== activeIndex) scrollToIndex(activeIndex)
		},
	)

	// Swipe -> active index, and lock discrete navigation while the user scroll /
	// fling is in flight. A fling can't be cancelled from JS, so we never navigate
	// over one: thumbnail/keyboard/button navigation is dropped upstream (see
	// `navigationLockedRef`) until the scroll settles, so the marker and the real
	// position can't diverge.
	createEffect(
		() => ctx.dir(),
		(dir) => {
			const el = viewport
			if (!el) return

			// True once a real `scroll` event has fired for the current lock. Touch
			// can lock speculatively (horizontal slide at 1x) with no compositor
			// scroll, and then nothing emits `scrollend`.
			let sawScrollSinceLock = false
			let frame = 0
			// Scrolling has fully stopped: unlock and reconcile the marker to the
			// resting position (in case a fling ended between two derived slides).
			const settle = () => {
				if (frame !== 0) {
					cancelAnimationFrame(frame)
					frame = 0
				}
				window.clearTimeout(idleTimer)
				idleTimer = 0
				sawScrollSinceLock = false
				pinchInterrupted = false
				touchLiftedWhileLocked = false
				navigationLockedRef.current = false
				programmatic = false
				refitIfResized()
				// Resize re-snap owns the marker: don't adopt a stale mid-layout index.
				if (resizing) {
					return
				}
				const derived = indexFromScroll(el)
				if (derived !== ctx.activeIndex()) ctx.setActiveIndex(derived, 'scroll')
			}
			// Gecko advertises `scrollend` but frequently never fires it for a wheel
			// scroll that settles through scroll snap (Bugzilla 1993068), and can
			// deliver a late `scroll` after `scrollend`, which re-locks with no
			// follow-up settle signal. Treat Firefox as a no-`scrollend` engine:
			// `scrollend` still settles immediately when it fires; the quiet-gap
			// timer is the guaranteed release.
			const scrollendReliable = 'onscrollend' in window && !isFirefox()
			const armIdleFallback = () => {
				window.clearTimeout(idleTimer)
				idleTimer = 0
				// `scrollend` is the settle signal (user released, scroller at rest). A
				// quiet gap is not: turning a trackpad swipe vertical stops `scroll`
				// events without ending the gesture. Only engines without a reliable
				// `scrollend` fall back to idle, unless a trackpad pinch aborted the
				// swipe or the last finger already lifted while locked.
				if (scrollendReliable && !pinchInterrupted && !touchLiftedWhileLocked) {
					return
				}
				idleTimer = window.setTimeout(settle, SCROLL_IDLE_MS)
			}
			const lockUserScroll = () => {
				if (programmatic) return
				if (!navigationLockedRef.current) sawScrollSinceLock = false
				navigationLockedRef.current = true
				// Arm settle when locking. `onScroll` may set the lock before `process`
				// runs; if that rAF is skipped (programmatic race) or this effect
				// rebinds, a bare lock with no settle path leaves pull/pinch/double-tap
				// dead until the next real swipe.
				armIdleFallback()
			}

			const isParkedOnJumpTarget = () =>
				Math.abs(readInlineScroll(el, dir) - jumpTarget) < 1

			const process = () => {
				frame = 0
				// Entire programmatic jump window (exact set + snap restore): ignore.
				// Clearing happens in `scrollToIndex`'s rAF tail: do not clear here on
				// "near target", or the restore frame's scroll is misclassified.
				refitIfResized()
				if (programmatic || resizing) {
					// Race: `onScroll` may have locked in the same frame before
					// `scrollToIndex` flipped `programmatic`. Undo the false fling lock.
					sawScrollSinceLock = false
					pinchInterrupted = false
					touchLiftedWhileLocked = false
					navigationLockedRef.current = false
					window.clearTimeout(idleTimer)
					idleTimer = 0
					return
				}
				// Late echo after the programmatic flag cleared (snap restore /
				// subpixel re-set): still parked on the jump target. A real user swipe
				// changes `scrollLeft` before this handler runs, so it won't match.
				if (isParkedOnJumpTarget()) {
					sawScrollSinceLock = false
					pinchInterrupted = false
					touchLiftedWhileLocked = false
					navigationLockedRef.current = false
					window.clearTimeout(idleTimer)
					idleTimer = 0
					return
				}
				// `scrollend` already settled (cmd +/- aborts the swipe, then this rAF
				// from the last `scroll` used to re-lock with no follow-up scrollend).
				if (!navigationLockedRef.current) return
				const derived = indexFromScroll(el)
				if (derived !== ctx.activeIndex()) ctx.setActiveIndex(derived, 'scroll')
			}
			const onScroll = () => {
				// Lock synchronously, don't wait for the rAF `process` tick. A second
				// finger can land in the same frame as the first scroll event; delaying
				// the lock lets zoom arm a pinch mid-swipe. Skip programmatic jumps and
				// open/snap echoes still parked on the jump target.
				refitIfResized()
				if (!programmatic && !resizing && !isParkedOnJumpTarget()) {
					lockUserScroll()
					sawScrollSinceLock = true
				}
				if (frame === 0) frame = requestAnimationFrame(process)
			}

			// iOS Safari often starts compositor scrolling without delivering
			// `pointermove` to Zoom, so a second finger can arm a pinch before the
			// first `scroll` event flips the lock. Capture-phase touch listeners lock
			// at 1x as soon as a single finger slides horizontally (or a second finger
			// lands after that). Vertical slides are pull-to-dismiss: do not lock.
			// When already zoomed, don't lock from touch alone: that would abort
			// one-finger pan / intentional pinch via `isScrollingRef`.
			const TOUCH_LOCK_PX = 10
			let touchStartX = 0
			let touchStartY = 0
			let sawSingleFinger = false
			let singleFingerSlid = false
			let hadMultiTouch = false
			const isAtRestZoom = () =>
				(ctx.activeZoomRef.current?.getZoom() ?? 1) <= 1 + 1e-6

			const onTouchStart = (event: TouchEvent) => {
				if (event.touches.length > 1) {
					hadMultiTouch = true
					if (sawSingleFinger && singleFingerSlid && isAtRestZoom()) {
						lockUserScroll()
					}
					return
				}
				if (event.touches.length === 1) {
					sawSingleFinger = true
					singleFingerSlid = false
					touchStartX = event.touches[0]!.clientX
					touchStartY = event.touches[0]!.clientY
					// A new touch sequence owns settle semantics again: while a finger is
					// down, only `scrollend` (or this touch's own lift) may release the
					// lock; a stale lift-armed quiet gap must not fire mid-drag.
					touchLiftedWhileLocked = false
				}
			}
			const onTouchMove = (event: TouchEvent) => {
				// Leftover finger after a pinch is not a gallery swipe: snap-back often
				// reports 1x while that finger is still down, and treating it as a
				// horizontal slide would lock with no `scroll`/`scrollend`.
				if (hadMultiTouch) return
				if (event.touches.length !== 1 || !sawSingleFinger || singleFingerSlid)
					return
				const touch = event.touches[0]!
				const dx = touch.clientX - touchStartX
				const dy = touch.clientY - touchStartY
				if (Math.hypot(dx, dy) < TOUCH_LOCK_PX) {
					return
				}
				singleFingerSlid = true
				// Horizontal slide -> gallery swipe. Vertical -> pull-to-dismiss.
				if (isAtRestZoom() && Math.abs(dx) >= Math.abs(dy)) {
					lockUserScroll()
				}
			}
			const onTouchEnd = (event: TouchEvent) => {
				if (event.touches.length > 0) return
				sawSingleFinger = false
				singleFingerSlid = false
				hadMultiTouch = false
				// Speculative touch lock with no compositor scroll: nothing will emit
				// `scrollend`. Unlock so the next pull/pinch/double-tap isn't dead. A
				// real swipe that did scroll still waits for `scrollend` (momentum).
				if (navigationLockedRef.current && !sawScrollSinceLock) {
					settle()
				} else if (navigationLockedRef.current) {
					// Real scroll seen and every finger is up. `scrollend` is the fast
					// path, but iOS Safari can drop it when a rubber-band bounce overlaps
					// a touch that didn't scroll. Arm the quiet-gap release as the
					// guaranteed fallback: momentum scroll events keep re-arming it (see
					// armIdleFallback), so it can only fire once the scroll truly rests.
					touchLiftedWhileLocked = true
					armIdleFallback()
				}
			}

			// Trackpad pinch mid-swipe: Safari GestureEvent / Chrome ctrlKey+wheel /
			// Safari cmd+scroll (metaKey). Must stay passive: a non-passive wheel on
			// this scroller kills Safari compositor momentum. Observation only.
			const onTrackpadPinch = (event: Event) => {
				if (!navigationLockedRef.current) return
				if (event.type === 'wheel') {
					const wheel = event as WheelEvent
					if (!wheel.ctrlKey && !wheel.metaKey) return
				}
				pinchInterrupted = true
				armIdleFallback()
			}

			el.addEventListener('scroll', onScroll, { passive: true })
			el.addEventListener('scrollend', settle)
			el.addEventListener('wheel', onTrackpadPinch, {
				passive: true,
				capture: true,
			})
			el.addEventListener('gesturestart', onTrackpadPinch, { capture: true })
			el.addEventListener('gesturechange', onTrackpadPinch, { capture: true })
			el.addEventListener('touchstart', onTouchStart, {
				passive: true,
				capture: true,
			})
			el.addEventListener('touchmove', onTouchMove, {
				passive: true,
				capture: true,
			})
			el.addEventListener('touchend', onTouchEnd, {
				passive: true,
				capture: true,
			})
			el.addEventListener('touchcancel', onTouchEnd, {
				passive: true,
				capture: true,
			})
			return () => {
				// The lock lives on the root and outlives this scroller: a close
				// mid-swipe must not leave the next open's navigation locked.
				navigationLockedRef.current = false
				if (frame !== 0) cancelAnimationFrame(frame)
				window.clearTimeout(idleTimer)
				window.clearTimeout(repaintTimer)
				idleTimer = 0
				el.removeEventListener('scroll', onScroll)
				el.removeEventListener('scrollend', settle)
				el.removeEventListener('wheel', onTrackpadPinch, true)
				el.removeEventListener('gesturestart', onTrackpadPinch, true)
				el.removeEventListener('gesturechange', onTrackpadPinch, true)
				el.removeEventListener('touchstart', onTouchStart, true)
				el.removeEventListener('touchmove', onTouchMove, true)
				el.removeEventListener('touchend', onTouchEnd, true)
				el.removeEventListener('touchcancel', onTouchEnd, true)
			}
		},
	)

	// Unmount mid-jump: never leave the host with snap suppressed, and clear the
	// published viewport if we still own the slot.
	onCleanup(() => {
		const el = viewport
		if (!el) return
		if (ctx.slidesViewportRef.current === el)
			ctx.slidesViewportRef.current = null
		snapSuppressDepth = 0
		el.style.scrollSnapType = SLIDES_SCROLL_SNAP_TYPE
		viewport = null
		ctx.notifySlidesViewport()
	})

	return (
		<LightboxSlidesPreloadContext value={preload}>
			<div
				role="group"
				{...{ [LightboxSlidesDataAttributes.slides]: '' }}
				// APG Carousel pattern: `aria-roledescription="carousel"` (translated)
				// and an `aria-label` naming which carousel are the consumer's to pass.
				// No `tabindex` here, deliberately: Content takes focus when the dialog
				// opens and owns Arrow / Home / End, which move the scroller through
				// real navigation; a tab stop would hand the same arrow keys a second
				// (native, non-snapping) handler.
				data-orientation="horizontal"
				{...others}
				ref={(node) => {
					viewport = node
					// Publish for scroll-linked chrome (ThumbnailStrip).
					ctx.slidesViewportRef.current = node
					ctx.notifySlidesViewport()
					const r = props.ref
					if (typeof r === 'function') r(node)
				}}
				data-active-index={String(ctx.activeIndex())}
				data-direction={ctx.direction()}
				style={{
					// The scroller assumptions, baked in. Consumers can still layer
					// gap/padding/scrollbar-hiding via style; the offset-based geometry
					// accounts for any gap automatically.
					display: 'flex',
					'overflow-x': 'auto',
					'overflow-y': 'hidden',
					'overscroll-behavior-x': 'contain',
					'scroll-snap-type': SLIDES_SCROLL_SNAP_TYPE,
					// Programmatic navigation sets scrollLeft directly (instant); a smooth
					// scroll-behavior would turn those exact jumps into animations that
					// snap-stop:always could intercept.
					'scroll-behavior': 'auto',
					'scrollbar-width': 'none',
					// Opt out of scroll anchoring: the default can nudge `scrollLeft`
					// during resize/reflow and fight snap-after-layout / our active-index pin.
					'overflow-anchor': 'none',
					...props.style,
					// Containing block for slides so `offsetLeft` is scroller-relative (a
					// static scroller inside a positioned dialog otherwise inherits the
					// dialog inset and lags the active index).
					position: 'relative',
					// Size container so snug stage/snap CSS can use cqw/cqh against this
					// scrollport (consumer styles; not a new prop).
					'container-type': 'size',
				}}
			>
				{props.children}
			</div>
		</LightboxSlidesPreloadContext>
	)
}
