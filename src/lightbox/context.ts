/**
 * The Lightbox root context, ported from ramka's `lightbox-context.tsx`,
 * `lightbox-store.ts` and `lightbox-zoom-context.tsx`.
 *
 * React needed three contexts and an external store so a 1000-item gallery
 * would not re-render on every swipe. Solid has no re-render: a part that
 * reads `ctx.activeIndex()` inside JSX, a memo or an effect re-runs only that
 * read. So there is one context, its reactive values are accessors, and what
 * ramka keeps in refs (read synchronously inside gestures and transitions)
 * stays in `Ref` boxes with the same names.
 */
import type { JSX } from '@solidjs/web'

import { createContext, useContext } from 'solid-js'

import type { TextDirection } from './lightbox-direction'
import type { SlidesGeometry } from './lightbox-slides-geometry'
import type { Ref } from './ref'
import type { LightboxViewTransitionPreset } from './vt-timing'

export type NavigationSource =
	| 'trigger'
	| 'keyboard'
	| 'thumbnail'
	| 'button'
	| 'scroll'
	| 'imperative'

/** The connected Trigger an item of the open gallery morphs to and from. */
export interface LightboxTriggerMatch {
	element: HTMLElement
	/** The trigger's own `imageRef`; `null` for a stand-in, which shows another photo. */
	image: HTMLImageElement | null
	/** A "+N" tile covering the item through `overflowItemIds`. */
	standIn: boolean
}

/** A mounted Trigger, joined to its item by `itemId`. */
export interface LightboxTriggerRegistration {
	id: string
	itemId: string
	/** Items this trigger stands in for (a "+N" tile). */
	overflowItemIds?: readonly string[]
	element: HTMLElement | null
	image: HTMLImageElement | null
	morphElement: HTMLElement | null
}

export interface LightboxCloseOptions {
	/**
	 * Whether the trigger that regains focus shows a focus ring: `true` after a
	 * keyboard close, `false` after a pointer close, omitted to leave it to the
	 * browser.
	 */
	focusVisible?: boolean
}

/** What the active slide's `LightboxZoom` publishes for the toolbar and keyboard. */
export interface ActiveZoomControls {
	canZoomIn: boolean
	canZoomOut: boolean
	zoomIn: () => void
	zoomOut: () => void
	reset: (rapid?: boolean) => void
	panBy: (dx: number, dy: number) => void
	keyboardPanDistance: number
	getZoom: () => number
}

export type PublishActiveZoom = (
	next:
		| ActiveZoomControls
		| null
		| ((prev: ActiveZoomControls | null) => ActiveZoomControls | null),
) => void

export interface LightboxContextValue {
	// ── Reactive state (accessors) ──────────────────────────────────────────
	open: () => boolean
	/** Whether the portal is in the DOM (stays true through exit animations). */
	mounted: () => boolean
	/** Mounted but must not paint yet (the view-transition open prepares hidden). */
	preparing: () => boolean
	activeIndex: () => number
	activeItemId: () => string | undefined
	/** An open by `itemId` waits for its item to register. */
	resolvingOpen: () => boolean
	/** Navigation order of the last change, not reading direction. */
	direction: () => 'forward' | 'backward'
	dir: () => TextDirection
	dirAttribute: () => TextDirection | undefined
	itemCount: () => number
	loop: () => boolean
	hasTablist: () => boolean
	viewTransition: () => boolean
	transitionPreset: () => boolean | LightboxViewTransitionPreset | undefined
	morphTo: () => 'active' | 'origin' | 'closest'
	/** Caption registered by the item at `index`. */
	captionAt: (index: number) => JSX.Element | undefined
	/** The active slide's zoom controls, or null when it has no `LightboxZoom`. */
	activeZoom: () => ActiveZoomControls | null
	/** Changes whenever the itemId registry changes. */
	registryVersion: () => number
	/** Index of a registered `itemId` (read with `registryVersion` to track). */
	indexOfItemId: (itemId: string) => number | undefined
	/** The trigger that opened the lightbox (current while `open()` is read). */
	openingElement: () => HTMLElement | null
	/** The trigger a close would morph to, while open. */
	morphTargetElement: () => HTMLElement | null

	// ── Actions ─────────────────────────────────────────────────────────────
	setOpen: (open: boolean, options?: LightboxCloseOptions) => void
	setActiveIndex: (index: number, source: NavigationSource) => void
	/** Discrete navigation: through the thumbnail strip when one is mounted. */
	navigate: (index: number, source: NavigationSource) => void
	openFromTrigger: (reg: LightboxTriggerRegistration) => void
	registerItem: (index: number) => () => void
	registerItemId: (itemId: string, index: number) => () => void
	registerTrigger: (reg: LightboxTriggerRegistration) => () => void
	/** Re-sync a registration whose element or image changed. */
	touchTrigger: (reg: LightboxTriggerRegistration) => void
	registerTablist: () => () => void
	registerCaption: (index: number, caption: JSX.Element) => () => void
	subscribeOpenComplete: (listener: () => void) => () => void
	triggerAt: (index: number) => LightboxTriggerMatch | null
	publishActiveZoom: PublishActiveZoom

	// ── Synchronous state (refs) ────────────────────────────────────────────
	baseId: string
	/** True from the start of an open until its transition finishes. */
	openTransitionPendingRef: Ref<boolean>
	/**
	 * Set by Slides while a user scroll or fling is in flight: discrete
	 * navigation, pull-to-dismiss and zoom gestures defer to it.
	 */
	navigationLockedRef: Ref<boolean>
	dialogElementRef: Ref<HTMLElement | null>
	stageElementRef: Ref<HTMLElement | null>
	backdropElementRef: Ref<HTMLElement | null>
	activeItemElementRef: Ref<HTMLElement | null>
	itemMorphElementsRef: Ref<WeakMap<HTMLElement, HTMLElement>>
	destinationMorphElementRef: Ref<HTMLElement | null>
	openingTriggerIndexRef: Ref<number>
	openingTriggerElementRef: Ref<HTMLElement | null>
	openingTriggerImageRef: Ref<HTMLImageElement | null>
	activeZoomRef: Ref<ActiveZoomControls | null>

	// ── Slides bridge ───────────────────────────────────────────────────────
	slidesViewportRef: Ref<HTMLElement | null>
	slidesGeometryRef: Ref<SlidesGeometry>
	subscribeSlidesViewport: (listener: () => void) => () => void
	notifySlidesViewport: () => void
	thumbnailStripSelectRef: Ref<
		((index: number, source: NavigationSource) => void) | null
	>
}

export const LightboxContext = createContext<LightboxContextValue>(undefined, {
	name: 'LightboxContext',
})

export function useLightboxContext(): LightboxContextValue {
	return useContext(LightboxContext)
}
