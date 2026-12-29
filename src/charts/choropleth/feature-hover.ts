// Ported from bklit-tanstack-charts (MIT) migrated/charts/choropleth/feature-hover.ts at 9bdabac.
import type { ChartPoint } from '@tanstack/charts'

import { createEffect, onSettled, untrack } from 'solid-js'

import type { GeoGeometry, ProjectionHolder } from './focus'
import type { ChoroplethFeature, HoverStore } from './types'
import type { RenderedChart } from './wheel'

import { writePresence } from '../../motion/chart/host-write'
import { erase } from '../erased-types'
import { useKeyboardFocusHold } from '../keyboard-hold'
import { useMousePressFreeze, useTapFocus } from '../touch-focus'
import { FeatureHighlight } from './highlight'
import { FEATURES_ID } from './projection'
import { baseTooltipPoint } from './tooltip'

const createHoverStore = (): HoverStore => {
	const store: HoverStore = {
		hovered: null,
		listeners: new Set(),
		set: (hovered, tooltip) => {
			if (store.hovered === hovered && store.tooltip === tooltip) {
				return
			}
			store.hovered = hovered
			store.tooltip = tooltip
			store.version += 1
			for (const listener of store.listeners) {
				listener()
			}
		},
		subscribe: (listener) => {
			store.listeners.add(listener)
			return (): void => {
				store.listeners.delete(listener)
			}
		},
		tooltip: null,
		version: 0,
	}
	return store
}

interface FeatureHover {
	readonly hoverStore: HoverStore
	readonly renderRef: { readonly current: RenderedChart | null }
	readonly isHeld: () => boolean
	readonly handleRender: (context: Partial<RenderedChart>) => void
	readonly handleFocusChange: (
		point: ChartPoint<ChoroplethFeature> | null,
	) => void
}

/** Host-attribute hover state, owned highlight svg, and touch/keyboard holds for ChoroplethChart. */
export const useFeatureHover = (options: {
	readonly hostRef: { readonly current: HTMLDivElement | null }
	readonly holder: ProjectionHolder
	readonly geometry: GeoGeometry
	readonly transform: () => ProjectionHolder['transform']
	readonly zoomEnabled: () => boolean
}): FeatureHover => {
	const { hostRef, holder, geometry, transform, zoomEnabled } = options
	const hoverStore = createHoverStore()
	const renderRef: { current: RenderedChart | null } = { current: null }
	const highlight = new FeatureHighlight(FEATURES_ID)

	onSettled(() => {
		const el = hostRef.current
		if (!el) {
			return
		}
		el.append(highlight.root)
		return () => {
			highlight.root.remove()
		}
	})

	const handleRender = (context: Partial<RenderedChart>): void => {
		const { scene, interaction } = context
		if (!scene || !interaction) {
			return
		}
		renderRef.current = { interaction, scene }
		holder.renderedPoints = scene.points
		highlight.refresh(erase(scene))
	}

	// bklit hovers on mouseenter / mouseleave, so a tap hovers until a tap elsewhere; a zoomable map's drag (visx / use-gesture) also captures the press and pans by touch.
	const getInteraction = () => erase(renderRef.current?.interaction)
	useMousePressFreeze(hostRef, getInteraction, untrack(zoomEnabled))
	useTapFocus(hostRef, getInteraction, { mode: 'tap' })
	// Keyboard-held focus survives a pointer pass (kit/keyboard-hold.ts).
	const holdFocus = useKeyboardFocusHold(hostRef, getInteraction)

	const handleFocusChange = (
		point: ChartPoint<ChoroplethFeature> | null,
	): void => {
		holdFocus(erase(point))
		// bklit removes the tooltip the instant the pointer leaves a country (no exit); the native exit spring would
		// keep it up for ~270ms, so an idle flag on the host lets CSS drop it at once (no definition/Solid work).
		const onFeature = point?.markId === FEATURES_ID
		const host = hostRef.current
		writePresence(host, 'data-gc-idle', !onFeature)
		// Presence only: the dim is one group-level rule (fades on enter, snaps on leave; a feature-to-feature move leaves it alone, so
		// only the highlight swaps, like bklit's highlighted path).
		writePresence(host, 'data-hover', onFeature)
		if (!onFeature) {
			highlight.hide()
			hoverStore.set(null, null)
			return
		}
		const scene = renderRef.current?.scene
		if (scene) {
			highlight.show(erase(scene), point.key)
		}
		// bklit's tooltipData: the clamped centroid in unzoomed space (consumers apply the zoom transform, as bklit's tooltip does).
		const base = baseTooltipPoint(holder, point.datum) ?? {
			x: point.x,
			y: point.y,
		}
		hoverStore.set(point.datumIndex, {
			feature: point.datum,
			featureIndex: point.datumIndex,
			...base,
		})
	}

	// Pan/zoom re-renders without touching the definition; a held feature the zoom carries out of view is cleared like bklit's mouseleave.
	createEffect(transform, () => {
		const held = hoverStore.tooltip?.feature
		if (held === undefined || geometry.visible(held)) {
			return
		}
		renderRef.current?.interaction.setControlledFocus(null)
	})

	return {
		handleFocusChange,
		handleRender,
		hoverStore,
		isHeld: holdFocus.isHeld,
		renderRef,
	}
}
