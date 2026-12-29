import type { JSX } from '@solidjs/web'

import { createEffect, createMemo, omit, onCleanup, Show } from 'solid-js'

import { useLightboxContext } from './context'
import {
	LightboxItemContext,
	type LightboxItemContextValue,
} from './item-context'
import { LightboxItemDataAttributes } from './lightbox-data-attributes'
import { tryPaintCanvasPlaceholder } from './lightbox-placeholder'
import { useSlidesPreload } from './slides'

/**
 * Values handed to an item's function children. Read `active`, `visible` and
 * `index` where they are used (in JSX or a memo): they are live getters.
 */
export interface LightboxItemRenderState {
	/** Whether this item is the active slide. */
	readonly active: boolean
	/** Whether this item is within the preload window (rendered). */
	readonly visible: boolean
	/** This item's index. */
	readonly index: number
	/**
	 * Attach to the destination `<img>`. Until the full-resolution pixels load,
	 * the lightbox bridges the open morph by painting the opening trigger's
	 * already-decoded thumbnail into a `<canvas>` underlay behind this image,
	 * then removes it once the image is painted.
	 */
	imageRef: (node: HTMLImageElement | null) => void
	/**
	 * Optional. Attach to override what morphs (defaults to the image). Use when
	 * a wrapper, e.g. a rounded card around the image, should morph instead.
	 */
	morphRef: (node: HTMLElement | null) => void
}

export interface LightboxItemProps extends Omit<
	JSX.HTMLAttributes<HTMLDivElement>,
	'ref' | 'style' | 'children'
> {
	ref?: (el: HTMLDivElement) => void
	style?: JSX.CSSProperties
	/** This item's position in the viewer. */
	index: number
	/**
	 * Stable key for this item: what Triggers open, `value` names and
	 * `onValueChange` reports. Unique within the gallery.
	 */
	itemId: string
	/** Optional caption for this item, displayed by `LightboxCaption`. */
	caption?: JSX.Element
	/**
	 * Static children, or a function that receives per-item state plus
	 * `imageRef` / `morphRef`. Prefer the function and attach `imageRef` to your
	 * `<img>` so the open transition bridges the blank frame with the trigger's
	 * thumbnail.
	 */
	children?: JSX.Element | ((state: LightboxItemRenderState) => JSX.Element)
}

/**
 * An individual lightbox item. Inside `LightboxSlides`, only renders when
 * within the preload window (active index +/- preload distance); outside
 * Slides every item stays mounted. When active, registers its element so view
 * transitions can morph to and from it.
 *
 * For the smoothest open transition, images inside the active item should be
 * eagerly loaded so they are decoded before the view transition captures the
 * "new" snapshot (the lightbox waits up to 200ms for the decode).
 */
export function LightboxItem(props: LightboxItemProps) {
	const ctx = useLightboxContext()
	const preload = useSlidesPreload()
	const others = omit(
		props,
		'ref',
		'style',
		'children',
		'index',
		'itemId',
		'caption',
	)

	const isActive = createMemo(
		() => !ctx.resolvingOpen() && props.index === ctx.activeIndex(),
	)
	const isVisible = createMemo(() => {
		if (ctx.resolvingOpen()) return false
		const itemCount = ctx.itemCount()
		const linearDist = Math.abs(props.index - ctx.activeIndex())
		const distance =
			ctx.loop() && itemCount > 0
				? Math.min(linearDist, itemCount - linearDist)
				: linearDist
		return distance <= preload()
	})

	let internalEl: HTMLDivElement | null = null
	// The destination image the consumer designated via `imageRef`, if any.
	let imageNode: HTMLImageElement | null = null
	// The morph node the consumer designated via `morphRef`, if any.
	let morphNode: HTMLElement | null = null
	// Sized media host from `LightboxMedia` (preferred morph + placeholder host).
	let mediaNode: HTMLElement | null = null
	let setMediaPlaceholder: ((on: boolean) => void) | null = null

	// Register (or clear) this item's morph target: explicit `morphRef` ->
	// `LightboxMedia` -> `imageRef`. Keyed by the item element. Prefer Media so
	// the open morph targets the sized media box (not Zoom's transform wrapper).
	const registerMorphElement = () => {
		const container = internalEl
		const registry = ctx.itemMorphElementsRef.current
		if (!container || !registry) return
		const node = morphNode ?? mediaNode ?? imageNode
		if (node) registry.set(container, node)
		else registry.delete(container)
	}

	// Placeholder: bridge the blank frame until the destination image loads by
	// painting this index's already-decoded trigger thumbnail into a `<canvas>`
	// behind the image (falling back to a CSS background), then remove it on
	// load. `arm` runs when the item enters the preload window and when the
	// image is wired after that (Media discovers its `<img>` in its own effect,
	// which may run after this item's).
	let disarm: (() => void) | null = null
	const arm = () => {
		if (disarm) return
		const img = imageNode
		if (!img) return
		if (img.complete && img.naturalWidth > 0) return // already decoded

		const index = props.index
		const clicked =
			ctx.openingTriggerIndexRef.current === index
				? ctx.openingTriggerImageRef.current
				: null
		const trigger = ctx.triggerAt(index)
		const source = clicked ?? trigger?.image ?? null
		const src = source?.currentSrc ?? ''
		if (!src) return

		const cs = getComputedStyle(img)
		const fit = cs.objectFit === 'contain' ? 'contain' : 'cover'

		// Prefer a <canvas> underlay over a CSS background. WHY: during the open
		// morph WebKit routinely captures the destination's "new" view-transition
		// snapshot before an async image decode lands, so a `background-image` is
		// blank for the first frame(s) and at the VT->live handoff. A canvas is a
		// pre-rasterized bitmap: `drawImage` of the already-decoded trigger
		// thumbnail is synchronous, so its backing store is ready before the
		// snapshot and survives the handoff with no re-decode. The letterbox rect
		// is sized from the trigger's intrinsic dimensions (`source.natural*`).
		//
		// Canvas host must be `LightboxMedia` or an explicit non-img `morphRef`.
		// Without a host, fall back to the CSS background on the destination image.
		const canvasHost = morphNode ?? mediaNode
		const canvasRestore =
			canvasHost && canvasHost !== img
				? tryPaintCanvasPlaceholder({
						img,
						source,
						fit,
						objectPosition: cs.objectPosition,
						host: canvasHost,
					})
				: null

		let restore: () => void
		if (canvasRestore) {
			const notifyMedia = canvasHost === mediaNode
			if (notifyMedia) setMediaPlaceholder?.(true)
			restore = () => {
				canvasRestore()
				if (notifyMedia) setMediaPlaceholder?.(false)
			}
		} else {
			// Paint the thumbnail as the <img>'s own CSS background. Size it
			// OURSELVES in px (not the `cover|contain` keyword, which resolves
			// against the background's async-reported intrinsic ratio and briefly
			// degenerates to filling the box) using the trigger's intrinsic size.
			const saved = {
				image: img.style.backgroundImage,
				size: img.style.backgroundSize,
				position: img.style.backgroundPosition,
				repeat: img.style.backgroundRepeat,
			}
			restore = () => {
				img.style.backgroundImage = saved.image
				img.style.backgroundSize = saved.size
				img.style.backgroundPosition = saved.position
				img.style.backgroundRepeat = saved.repeat
			}
			img.style.backgroundImage = `url("${src}")`
			const boxW = img.clientWidth
			const boxH = img.clientHeight
			const natW = source?.naturalWidth ?? 0
			const natH = source?.naturalHeight ?? 0
			if (boxW > 0 && boxH > 0 && natW > 0 && natH > 0) {
				const scale =
					fit === 'contain'
						? Math.min(boxW / natW, boxH / natH)
						: Math.max(boxW / natW, boxH / natH)
				img.style.backgroundSize = `${natW * scale}px ${natH * scale}px`
			} else {
				img.style.backgroundSize = fit
			}
			img.style.backgroundPosition = cs.objectPosition || 'center'
			img.style.backgroundRepeat = 'no-repeat'
		}

		let cleared = false
		let rafA = 0
		let rafB = 0
		let imagePainted = false

		// Only gate on the open transition when one is actually in flight as this
		// item mounts, i.e. the morphing slide. Items navigated to after the open
		// see no pending transition and clear on load as usual; otherwise they'd
		// wait forever for an open-complete that already fired.
		let openSettled = !ctx.openTransitionPendingRef.current

		// The placeholder is the bridge for the open morph, so two independent
		// conditions must BOTH hold before we pull it out from under the
		// destination <img>. Whichever lands last performs the single restore.
		//
		//   (a) the full-res image is actually painted. `load` only means the
		//       bytes arrived; the replaced content isn't composited until a
		//       later frame (notably mobile Safari). So decode() (pixels ready)
		//       then wait two animation frames before marking it painted.
		//   (b) the open transition has finished. Clearing the placeholder while
		//       the morph is still running flashes on mobile Safari, so we defer
		//       to `subscribeOpenComplete` (fires on open finish, and on close so
		//       an interrupted open still releases the gate).
		const tryRestore = () => {
			if (cleared || !imagePainted || !openSettled) return
			cleared = true
			restore()
		}
		const markPainted = () => {
			imagePainted = true
			tryRestore()
		}
		const scheduleRestore = () => {
			if (cleared) return
			rafA = requestAnimationFrame(() => {
				rafB = requestAnimationFrame(markPainted)
			})
		}
		const onLoad = () => {
			if (cleared) return
			if (typeof img.decode === 'function') {
				img.decode().then(scheduleRestore, scheduleRestore)
			} else {
				scheduleRestore()
			}
		}
		img.addEventListener('load', onLoad)

		const unsubscribeOpenComplete = openSettled
			? null
			: ctx.subscribeOpenComplete(() => {
					openSettled = true
					tryRestore()
				})

		disarm = () => {
			disarm = null
			img.removeEventListener('load', onLoad)
			unsubscribeOpenComplete?.()
			if (rafA) cancelAnimationFrame(rafA)
			if (rafB) cancelAnimationFrame(rafB)
			if (!cleared) restore()
		}
	}

	const imageRef = (node: HTMLImageElement | null) => {
		const changed = node !== imageNode
		imageNode = node
		registerMorphElement()
		if (!changed) return
		disarm?.()
		// Wired after mount (Media's effect): arm now. A node that is not yet
		// attached (a function child's ref) is armed by the visibility effect.
		if (node && node.isConnected && isVisible()) arm()
	}
	const morphRef = (node: HTMLElement | null) => {
		morphNode = node
		registerMorphElement()
	}
	const registerMedia = (node: HTMLElement | null) => {
		mediaNode = node
		registerMorphElement()
	}
	const registerPlaceholder = (
		setPlaceholder: ((on: boolean) => void) | null,
	) => {
		setMediaPlaceholder = setPlaceholder
	}

	// Before the placeholder effect below: registering joins this item's
	// trigger to its index, where that effect reads its thumbnail from.
	createEffect(
		() => [props.itemId, props.index] as const,
		([itemId, index]) => {
			if (typeof itemId !== 'string') return
			return ctx.registerItemId(itemId, index)
		},
	)

	createEffect(
		() => isVisible(),
		(visible) => {
			if (visible) arm()
			return () => disarm?.()
		},
	)

	// Register the active item element for view transitions (the open flow
	// flushes, then reads it).
	createEffect(
		() => [isActive(), isVisible()] as const,
		([active]) => {
			if (active && internalEl) ctx.activeItemElementRef.current = internalEl
		},
	)

	// The element leaves with `<Show>`: drop its morph registration.
	createEffect(
		() => isVisible(),
		(visible) => {
			if (!visible && internalEl) {
				ctx.itemMorphElementsRef.current?.delete(internalEl)
				internalEl = null
			}
		},
	)
	onCleanup(() => {
		if (internalEl) ctx.itemMorphElementsRef.current?.delete(internalEl)
	})

	createEffect(
		() => props.index,
		(index) => {
			return ctx.registerItem(index)
		},
	)

	createEffect(
		() => [props.index, props.caption] as const,
		([index, caption]) => {
			if (caption !== undefined) return ctx.registerCaption(index, caption)
		},
	)

	const renderState: LightboxItemRenderState = {
		get active() {
			return isActive()
		},
		get visible() {
			return isVisible()
		},
		get index() {
			return props.index
		},
		imageRef,
		morphRef,
	}

	const itemContext: LightboxItemContextValue = {
		get index() {
			return props.index
		},
		get active() {
			return isActive()
		},
		imageRef,
		morphRef,
		registerMedia,
		registerPlaceholder,
	}

	const content = (): JSX.Element => {
		const children = props.children
		return typeof children === 'function' ? children(renderState) : children
	}

	return (
		<Show when={isVisible()}>
			<LightboxItemContext value={itemContext}>
				<div
					// ARIA (WAI-ARIA APG). Tabbed carousel (thumbnails present): each item is
					// a `tabpanel` labelled by its `tab`. Standalone carousel: a `tabpanel`
					// with no owning `tab` is invalid, so the item is a `group` (APG
					// carousel slide); "slide" and the position in the name are copy the
					// consumer passes (`aria-roledescription`, `aria-label`).
					{...{ [LightboxItemDataAttributes.item]: '' }}
					id={`${ctx.baseId}-panel-${props.index}`}
					role={ctx.hasTablist() ? 'tabpanel' : 'group'}
					aria-labelledby={
						ctx.hasTablist() ? `${ctx.baseId}-tab-${props.index}` : undefined
					}
					{...others}
					ref={(node) => {
						internalEl = node
						registerMorphElement()
						const r = props.ref
						if (typeof r === 'function') r(node)
					}}
					data-active={isActive() ? '' : undefined}
					data-index={String(props.index)}
					// Inactive slides/panels are kept out of the a11y tree and tab order;
					// `inert` also blocks pointer/focus.
					aria-hidden={isActive() ? 'false' : 'true'}
					inert={isActive() ? undefined : true}
					style={{
						// Fill the Slide so Zoom's 100% has a definite box.
						width: '100%',
						height: '100%',
						// Pull-to-dismiss writes per-frame 2D transforms on the active item;
						// 2D transforms alone don't force compositor promotion, and without a
						// persistent layer the promote/demote at gesture start/end leaves
						// rasterization seams. Active-scoped so only one slide pays.
						'will-change': isActive() ? 'transform' : undefined,
						...props.style,
					}}
				>
					{content()}
				</div>
			</LightboxItemContext>
		</Show>
	)
}
