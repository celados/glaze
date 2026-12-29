import type { JSX } from '@solidjs/web'

/**
 * `LightboxZoom`: a headless zoom/pan surface, ported from ramka's
 * `lightbox-zoom.tsx` + `lightbox-zoom-runtime.tsx`.
 *
 * It renders a single `div` that captures pointer / wheel / gesture input and
 * a transform wrapper around `children`. State is exposed as attributes on the
 * host: `data-zoom` while scaled past 1x and `data-dragging` while panning.
 *
 * The host fills its box (`width`/`height: 100%`, `position: relative`) and is
 * a CSS size container so nested `Lightbox.Media` fit-box units (`cqw`/`cqh`)
 * resolve against its padding box. It sets no `overflow`: clipping belongs on
 * Content so zoomed media can paint outside the resting box.
 *
 * The zoom transform is applied to an internal wrapper that is not
 * consumer-configurable. `children` may be a function receiving the zoom
 * state (a getter object: read it inside JSX to stay reactive). The `ref` prop
 * receives the imperative `LightboxZoomRef` handle, not the host element.
 */
import {
	createEffect,
	createMemo,
	createSignal,
	omit,
	onCleanup,
	onSettled,
	untrack,
} from 'solid-js'

import { useLightboxContext, type ActiveZoomControls } from './context'
import {
	clampOffsetToViewport,
	computeMaxZoom,
	panOffsetRange,
} from './gesture-math'
import { useOptionalLightboxItemContext } from './item-context'
import { LightboxZoomDataAttributes } from './lightbox-data-attributes'
import { PoseController, type PoseSnapshot } from './pose-controller'
import { ref } from './ref'
import { createZoomGestures, type ZoomGestureConfig } from './use-zoom-gestures'
import { bindZoomChrome } from './zoom-chrome'
import { ZoomContext, type ZoomContextValue } from './zoom-context'
import { createZoomSession, type ZoomSessionDeps } from './zoom-session'

export interface LightboxZoomState {
	zoom: number
	maxZoom: number
	offsetX: number
	offsetY: number
	canZoomIn: boolean
	canZoomOut: boolean
	/** Whether the content is currently being dragged (panned). */
	dragging: boolean
}

export interface LightboxZoomRef {
	/** Current zoom level (live). */
	readonly zoom: number
	/** Resolved maximum zoom. */
	readonly maxZoom: number
	/** Current pan X (live). */
	readonly offsetX: number
	/** Current pan Y (live). */
	readonly offsetY: number
	/** Step zoom in by zoomStep. */
	zoomIn: () => void
	/** Step zoom out by zoomStep. */
	zoomOut: () => void
	/** Zoom to an absolute level, optionally recentering. */
	zoomTo: (
		target: number,
		options?: { rapid?: boolean; dx?: number; dy?: number },
	) => void
	/** Reset zoom and pan to the resting state. */
	reset: (rapid?: boolean) => void
}

export interface LightboxZoomProps extends Omit<
	JSX.HTMLAttributes<HTMLDivElement>,
	'children' | 'ref' | 'style'
> {
	/** Zoomable content, or a function receiving the zoom state. */
	children: JSX.Element | ((state: LightboxZoomState) => JSX.Element)
	/** Receives the imperative handle once mounted. */
	ref?: (handle: LightboxZoomRef) => void
	style?: JSX.CSSProperties
	/** Minimum zoom level. @default 1 */
	minZoom?: number
	/**
	 * Maximum zoom level. When not specified, auto-calculated from the
	 * first `<img>` child's natural dimensions vs container size.
	 * Falls back to 4 if no image dimensions are available.
	 */
	maxZoom?: number
	/** Multiplier for button/keyboard zoom steps. @default 2 */
	zoomStep?: number
	/** Enable zoom via bare scroll/trackpad without Ctrl. @default false */
	scrollToZoom?: boolean
	/** Wheel/trackpad zoom sensitivity factor. @default 100 */
	wheelSensitivity?: number
	/** Keyboard pan distance in content px per keypress. @default 50 */
	keyboardPanDistance?: number
	/** Max delay between clicks for double-click detection (ms). @default 300 */
	doubleClickDelay?: number
	/** Callback when zoom level changes. */
	onZoomChange?: (zoom: number) => void
}

const DEFAULT_MIN_ZOOM = 1
const DEFAULT_MAX_ZOOM_FALLBACK = 4
const DEFAULT_ZOOM_STEP = 2
const DEFAULT_WHEEL_SENSITIVITY = 100
const DEFAULT_KEYBOARD_PAN = 50
const DEFAULT_DOUBLE_CLICK_DELAY = 300
const DEFAULT_ANIMATION_DURATION = 300

const samePose = (a: PoseSnapshot, b: PoseSnapshot) =>
	a.zoom === b.zoom &&
	a.offsetX === b.offsetX &&
	a.offsetY === b.offsetY &&
	a.phase === b.phase &&
	a.animatesZoom === b.animatesZoom

export function LightboxZoom(props: LightboxZoomProps) {
	const rest = omit(
		props,
		'children',
		'ref',
		'style',
		'minZoom',
		'maxZoom',
		'zoomStep',
		'scrollToZoom',
		'wheelSensitivity',
		'keyboardPanDistance',
		'doubleClickDelay',
		'onZoomChange',
	)

	const ctx = useLightboxContext()
	const { dialogElementRef, stageElementRef, navigationLockedRef } = ctx
	const itemContext = useOptionalLightboxItemContext()
	// Outside an Item (a standalone zoom surface) the zoom counts as active.
	const isActive = createMemo(() => (itemContext ? itemContext.active : true))

	const minZoom = () => props.minZoom ?? DEFAULT_MIN_ZOOM
	const zoomStep = () => props.zoomStep ?? DEFAULT_ZOOM_STEP
	const keyboardPanDistance = () =>
		props.keyboardPanDistance ?? DEFAULT_KEYBOARD_PAN

	// Owned here for the whole lifetime.
	const containerRef = ref<HTMLElement | null>(null)
	const wrapperRef = ref<HTMLElement | null>(null)

	// ----- Pose engine (sole writer of the wrapper's style.transform) -----
	const reducedMotionPan = window.matchMedia(
		'(prefers-reduced-motion: reduce)',
	).matches
	// Starts at the default minimum; the slide-reset effect below applies a
	// custom `minZoom` before the first paint of any gesture.
	const controller = new PoseController(
		{ zoom: DEFAULT_MIN_ZOOM, offsetX: 0, offsetY: 0 },
		{
			reducedMotion: reducedMotionPan,
			defaultDiscreteDuration: DEFAULT_ANIMATION_DURATION,
		},
	)
	// The pose the view reads. A slide change (or a new `minZoom`) resets it
	// here, in the same flush as the change, so nothing paints the new slide
	// against the old pose; the slide-reset effect below then puts the
	// controller there, and its commit of the same pose changes nothing.
	const [pose, setPose] = createSignal<PoseSnapshot>(
		(): PoseSnapshot => {
			ctx.activeIndex()
			return {
				zoom: minZoom(),
				offsetX: 0,
				offsetY: 0,
				phase: 'idle',
				animatesZoom: false,
			}
		},
		{ equals: samePose },
	)
	const zoom = () => pose().zoom

	const [dragging, setDragging] = createSignal(false)
	const draggingRef = ref(false)

	let layoutCache: {
		stage: DOMRect
		viewport: DOMRect
		contentW: number
		contentH: number
	} | null = null
	let layoutCacheRaf: number | null = null

	const [imageDimensions, setImageDimensions] = createSignal<{
		w: number
		h: number
	} | null>(null)
	const [containerSize, setContainerSize] = createSignal<{
		w: number
		h: number
	} | null>(null)

	// ----- maxZoom -----
	const maxZoom = createMemo(() => {
		if (props.maxZoom !== undefined) return props.maxZoom
		const dims = imageDimensions()
		const size = containerSize()
		if (!dims || !size) return DEFAULT_MAX_ZOOM_FALLBACK
		return computeMaxZoom(
			dims.w,
			dims.h,
			size.w,
			size.h,
			minZoom(),
			DEFAULT_MAX_ZOOM_FALLBACK,
		)
	})

	createEffect(
		() => props.maxZoom,
		(maxZoomProp) => {
			if (maxZoomProp !== undefined) return
			const el = containerRef.current
			if (!el) return

			const measure = () => {
				const rect = el.getBoundingClientRect()
				setContainerSize((prev) =>
					prev && prev.w === rect.width && prev.h === rect.height
						? prev
						: { w: rect.width, h: rect.height },
				)
			}

			measure()
			const observer = new ResizeObserver(measure)
			observer.observe(el)
			return () => observer.disconnect()
		},
	)

	createEffect(
		() => ({ maxZoomProp: props.maxZoom, index: ctx.activeIndex() }),
		({ maxZoomProp }) => {
			const wrapper = wrapperRef.current
			if (!wrapper || maxZoomProp !== undefined) return

			const detect = () => {
				const img = wrapper.querySelector('img')
				if (img && img.naturalWidth > 0) {
					setImageDimensions({ w: img.naturalWidth, h: img.naturalHeight })
				}
			}

			detect()

			const observer = new MutationObserver(detect)
			observer.observe(wrapper, { childList: true, subtree: true })

			const handlers: Array<() => void> = []
			wrapper.querySelectorAll('img').forEach((img) => {
				const handler = () => detect()
				img.addEventListener('load', handler)
				handlers.push(() => img.removeEventListener('load', handler))
			})

			return () => {
				observer.disconnect()
				handlers.forEach((h) => h())
			}
		},
	)

	// ----- Layout measure (frame-scoped cache) -----
	const resolveContentSize = (fallbackRect: DOMRect) => {
		const wrapper = wrapperRef.current
		if (wrapper) {
			const media = wrapper.querySelector('[data-ramka-media]')
			if (media instanceof HTMLElement && media.offsetWidth > 0) {
				return { w: media.offsetWidth, h: media.offsetHeight }
			}
			const img = wrapper.querySelector('img')
			if (img && img.offsetWidth > 0) {
				return { w: img.offsetWidth, h: img.offsetHeight }
			}
		}
		return { w: fallbackRect.width, h: fallbackRect.height }
	}

	const measureStageLayout = () => {
		const cached = layoutCache
		if (cached) return cached
		const stage = containerRef.current?.getBoundingClientRect() ?? null
		if (!stage) return null
		const panViewportEl = stageElementRef.current ?? dialogElementRef.current
		const viewport = panViewportEl?.getBoundingClientRect() ?? stage
		const { w: contentW, h: contentH } = resolveContentSize(stage)
		const measured = { stage, viewport, contentW, contentH }
		layoutCache = measured
		if (typeof requestAnimationFrame === 'function' && layoutCacheRaf == null) {
			layoutCacheRaf = requestAnimationFrame(() => {
				layoutCacheRaf = null
				layoutCache = null
			})
		}
		return measured
	}

	onSettled(() => {
		const invalidate = () => {
			layoutCache = null
		}
		window.addEventListener('resize', invalidate)
		return () => window.removeEventListener('resize', invalidate)
	})

	const measurePanGeometry = (z: number) => {
		const layout = measureStageLayout()
		if (!layout) return null
		const { stage, viewport, contentW, contentH } = layout
		const cx = stage.left + stage.width / 2
		const cy = stage.top + stage.height / 2
		const min = minZoom()
		return {
			viewport,
			stage,
			contentW,
			contentH,
			x: panOffsetRange(contentW, z, viewport.left, viewport.right, cx, min),
			y: panOffsetRange(contentH, z, viewport.top, viewport.bottom, cy, min),
		}
	}

	const clampOffsets = (
		newOffsetX: number,
		newOffsetY: number,
		newZoom: number,
	) => {
		const geo = measurePanGeometry(newZoom)
		if (!geo) return { x: 0, y: 0 }
		return clampOffsetToViewport(
			newOffsetX,
			newOffsetY,
			geo.contentW,
			geo.contentH,
			newZoom,
			geo.viewport,
			geo.stage,
			minZoom(),
		)
	}

	// ----- Zoom session (policy) -----
	// Getters, so the session always sees the current props at event time.
	const sessionDeps: ZoomSessionDeps = {
		controller,
		measureStageLayout,
		measurePanGeometry,
		clampOffsets,
		get minZoom() {
			return minZoom()
		},
		get maxZoom() {
			return maxZoom()
		},
		get zoomStep() {
			return zoomStep()
		},
		reducedMotion: reducedMotionPan,
		isDragging: () => draggingRef.current,
		setDraggingUi: (value) => {
			draggingRef.current = value
			setDragging(value)
		},
		invalidateLayoutCache: () => {
			layoutCache = null
		},
	}
	const session = createZoomSession(() => sessionDeps)
	onCleanup(() => session.dispose())

	onSettled(() => {
		controller.attach(wrapperRef.current)
		const unsubscribe = controller.subscribeCommit(() =>
			setPose(controller.getSnapshot()),
		)
		setPose(controller.getSnapshot())
		return () => {
			unsubscribe()
			controller.attach(null)
		}
	})

	// ----- Slide reset -----
	createEffect(
		() => ({ index: ctx.activeIndex(), min: minZoom() }),
		({ min }) => {
			session.dispose()
			controller.replacePose({ zoom: min, offsetX: 0, offsetY: 0 })
			setImageDimensions(null)
		},
	)

	createEffect(zoom, (z) => {
		props.onZoomChange?.(z)
	})

	// ----- Chrome (Content data-zoomed / progress) -----
	// Re-bound after every commit so a late-mounted dialog still attaches.
	createEffect(
		() => ({
			active: isActive(),
			min: minZoom(),
			max: maxZoom(),
			zoom: zoom(),
		}),
		({ active, min, max }) => {
			return bindZoomChrome({
				controller,
				dialogElement: dialogElementRef.current,
				wrapperElement: wrapperRef.current,
				minZoom: min,
				maxZoom: max,
				isActive: active,
			})
		},
	)

	// ----- Gestures -----
	const gestureConfig = createMemo<ZoomGestureConfig>(() => ({
		minZoom: minZoom(),
		maxZoom: maxZoom(),
		zoomStep: zoomStep(),
		scrollToZoom: props.scrollToZoom ?? false,
		wheelSensitivity: props.wheelSensitivity ?? DEFAULT_WHEEL_SENSITIVITY,
		keyboardPanDistance: keyboardPanDistance(),
		doubleClickDelay: props.doubleClickDelay ?? DEFAULT_DOUBLE_CLICK_DELAY,
	}))

	createZoomGestures({
		containerRef,
		wrapperRef,
		config: gestureConfig,
		actions: session.actions,
		disabled: () => !isActive(),
		contentElementRef: dialogElementRef,
		currentZoom: zoom,
		isScrollingRef: navigationLockedRef,
		stageElementRef,
	})

	// ----- Derived state -----
	const offsetX = () => pose().offsetX
	const offsetY = () => pose().offsetY
	const animating = () => pose().phase !== 'idle'
	const canZoomIn = () => zoom() < maxZoom()
	const canZoomOut = () => zoom() > minZoom()

	const zoomTo: ZoomContextValue['zoomTo'] = (target, opts) =>
		session.changeZoom(target, opts?.rapid ?? false, opts?.dx, opts?.dy)

	const state: LightboxZoomState = {
		get zoom() {
			return zoom()
		},
		get maxZoom() {
			return maxZoom()
		},
		get offsetX() {
			return offsetX()
		},
		get offsetY() {
			return offsetY()
		},
		get canZoomIn() {
			return canZoomIn()
		},
		get canZoomOut() {
			return canZoomOut()
		},
		get dragging() {
			return dragging()
		},
	}

	const contextValue: ZoomContextValue = {
		get zoom() {
			return zoom()
		},
		get maxZoom() {
			return maxZoom()
		},
		get offsetX() {
			return offsetX()
		},
		get offsetY() {
			return offsetY()
		},
		get canZoomIn() {
			return canZoomIn()
		},
		get canZoomOut() {
			return canZoomOut()
		},
		zoomIn: session.zoomIn,
		zoomOut: session.zoomOut,
		zoomTo,
		reset: session.reset,
		changeOffsets: session.changeOffsets,
	}

	onSettled(() => {
		props.ref?.({
			get zoom() {
				return controller.getPose().zoom
			},
			get maxZoom() {
				return maxZoom()
			},
			get offsetX() {
				return controller.getPose().offsetX
			},
			get offsetY() {
				return controller.getPose().offsetY
			},
			zoomIn: session.zoomIn,
			zoomOut: session.zoomOut,
			zoomTo,
			reset: session.reset,
		})
	})

	// ----- Chrome outside the Zoom subtree (Lightbox.ZoomIn / ZoomOut) -----
	createEffect(
		() => ({
			active: isActive(),
			canZoomIn: canZoomIn(),
			canZoomOut: canZoomOut(),
			keyboardPanDistance: keyboardPanDistance(),
		}),
		(next) => {
			if (!next.active) return
			const controls: ActiveZoomControls = {
				canZoomIn: next.canZoomIn,
				canZoomOut: next.canZoomOut,
				zoomIn: session.zoomIn,
				zoomOut: session.zoomOut,
				reset: (rapid?: boolean) => session.reset(rapid),
				panBy: (dx: number, dy: number) => session.panStep(dx, dy),
				keyboardPanDistance: next.keyboardPanDistance,
				getZoom: session.getLiveZoom,
			}
			ctx.publishActiveZoom(controls)
			return () => {
				ctx.publishActiveZoom((prev) => (prev === controls ? null : prev))
			}
		},
	)

	// A render-function child runs once; its own JSX reads of `state` stay
	// reactive, so the subtree (the consumer's `<img>`) is never rebuilt on a
	// pose tick.
	const resolvedChildren = createMemo(() => {
		const children = props.children
		return typeof children === 'function'
			? untrack(() => children(state))
			: children
	})

	return (
		<ZoomContext value={contextValue}>
			<div
				{...rest}
				{...{ [LightboxZoomDataAttributes.host]: '' }}
				ref={(el) => {
					containerRef.current = el
				}}
				data-zoom={zoom() > 1 ? '' : undefined}
				data-dragging={dragging() ? '' : undefined}
				style={{
					position: 'relative',
					width: '100%',
					height: '100%',
					'container-type': 'size',
					'touch-action': zoom() > minZoom() ? 'none' : 'pan-x pan-y',
					cursor: dragging() ? 'grabbing' : zoom() > 1 ? 'grab' : undefined,
					'user-select': 'none',
					...props.style,
				}}
			>
				<div
					ref={(el) => {
						wrapperRef.current = el
					}}
					style={{
						width: '100%',
						height: '100%',
						display: 'flex',
						'align-items': 'center',
						'justify-content': 'center',
						'transform-origin': 'center center',
						// Promoted for the whole time the slide is active — not just while
						// zoomed/animating. The pose engine writes plain 2D transforms every
						// frame, and 2D transforms alone don't force compositor promotion,
						// so a gesture-scoped hint made the browser promote/demote exactly
						// at gesture boundaries — visible as rasterization seams next to
						// the image. Active-scoped keeps it to one promoted slide.
						'will-change':
							isActive() || zoom() > 1 || animating() ? 'transform' : undefined,
					}}
				>
					{resolvedChildren()}
				</div>
			</div>
		</ZoomContext>
	)
}
