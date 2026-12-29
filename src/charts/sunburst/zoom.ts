// Ported from bklit-tanstack-charts (MIT) migrated/charts/sunburst/zoom.ts at 9bdabac.
import type { ChartPoint, ChartScene } from '@tanstack/charts'

import { onSettled, untrack } from 'solid-js'

import type { useKeyboardFocusHold } from '../keyboard-hold'
import type { ArcDatum, Focus, SunburstModel } from './arcs'
import type { SunburstDatum } from './hub'

import { raiseAttribute } from '../../motion/chart/host-write'
import { erase } from '../erased-types'
import { isHub } from './hub'
import { setFlag } from './push'

// A zoom's hover drop (zoomTo): `data-bk-snap` on the host and `data-bk-s` on the dropped path's sectors; overlays hide, pushes and the step-aside snap back, the dim keeps its fade (chart.css).

interface ZoomInput {
	readonly model: () => SunburstModel
	readonly focus: () => Focus | undefined
	readonly focusId: () => string
	readonly setInternalFocusId: (id: string) => void
	readonly isFocusControlled: () => boolean
	readonly onFocusChange: () => ((focusId: string) => void) | undefined
	readonly setHoveredArcIndex: (index: number | null) => void
	readonly host: () => HTMLElement | undefined
	/** Arcs on the last hovered path (hover-grow.ts), for the snap. */
	readonly hoverPathRef: { readonly current: readonly number[] }
	readonly arcById: () => ReadonlyMap<string, ArcDatum>
	readonly holdFocus: ReturnType<typeof useKeyboardFocusHold>
}

type SunburstPoint = ChartPoint<SunburstDatum, number, number>

interface SunburstZoom {
	readonly handFocusOver: (
		scene: ChartScene<SunburstDatum, number, number>,
	) => void
	readonly noteSource: (source: 'pointer' | 'keyboard') => void
	readonly selectZoom: (point: SunburstPoint | null) => void
	readonly zoomTo: (nextId: string) => void
	readonly isZoomable: (datum: SunburstDatum) => boolean
}

export const useSunburstZoom = (input: Readonly<ZoomInput>): SunburstZoom => {
	// The node a keyboard zoom hands the focus to once the new view renders (null for a pointer zoom), and whether the last input was a key.
	let pendingFocus: string | null = null
	let keyZoom = false

	const isZoomable = (datum: SunburstDatum): boolean =>
		isHub(datum)
			? (untrack(input.focus)?.parentId ?? null) !== null
			: untrack(input.arcById).get(datum.id)?.hasChildren === true

	const zoomTo = (nextId: string): void => {
		const model = untrack(input.model)
		if (nextId === untrack(input.focusId) || !model.focusById.has(nextId)) {
			return
		}
		// bklit's zoomTo drops the hover and resets the grow at once (sunburst-chart.tsx:231-234), so only the dim eases (0.16s). The host keeps the dropped path in
		// `data-bk-snap` until the next hover (chart.css turns those transitions off); a hub click drops the hover (onFocusChange) earlier in the same click task.
		const host = input.host()
		if (host) {
			raiseAttribute(host, 'data-bk-snap')
			setFlag(host, 'a', 'data-bk-s', input.hoverPathRef.current)
		}
		input.setHoveredArcIndex(null)
		if (untrack(input.isFocusControlled)) {
			untrack(input.onFocusChange)?.(nextId)
		} else {
			input.setInternalFocusId(nextId)
		}
	}

	/** `change` runs before `onSelect` for both pointer and keyboard selects (renderer.ts:830,868). */
	const noteSource = (source: 'pointer' | 'keyboard'): void => {
		keyZoom = source === 'keyboard'
	}

	/** A keyboard zoom leaves the focus on the old view's point; hand it to the node chosen in `selectZoom` so it is visible at once. */
	const handFocusOver = (
		scene: ChartScene<SunburstDatum, number, number>,
	): void => {
		const pendingId = pendingFocus
		if (pendingId === null) {
			return
		}
		pendingFocus = null
		const target =
			scene.points.find(
				(point) => !isHub(point.datum) && point.datum.id === pendingId,
			) ?? scene.points.find((point) => isHub(point.datum))
		if (target !== undefined) {
			// Through the hold, so a blur clears it: a controller-set focus is skipped by the renderer's keyboard blur clear (renderer.ts:738).
			input.holdFocus.setKeyboardFocus(erase(target))
		}
	}

	const selectZoom = (point: SunburstPoint | null): void => {
		const datum = point?.datum
		const focus = untrack(input.focus)
		if (datum === undefined || focus === undefined) {
			return
		}
		const byKey = keyZoom
		if (isHub(datum)) {
			if (focus.parentId !== null) {
				// Zooming out lands on the node just left, which is drawn one level up.
				pendingFocus = byKey ? focus.id : null
				zoomTo(focus.parentId)
			}
			return
		}
		if (untrack(input.arcById).get(datum.id)?.hasChildren === true) {
			// Zooming in lands on the first drawn child (lowest arc index, as the keyboard order goes).
			const first = untrack(input.model).arcs.find(
				(arc) => arc.parentId === datum.id,
			)
			pendingFocus = byKey ? (first?.id ?? null) : null
			zoomTo(datum.id)
		}
	}

	// No native drill-out exists (TanStack's Escape handling covers pinned tooltips, cursors, brushes and the continuous zoom only), so Escape
	// within the host takes the hub click's path, landing on the node just left. At the root it is left alone for the page.
	const zoomOut = (): boolean => {
		const focus = untrack(input.focus)
		const parentId = focus?.parentId ?? null
		if (focus === undefined || parentId === null) {
			return false
		}
		pendingFocus = focus.id
		zoomTo(parentId)
		return true
	}

	onSettled(() => {
		const host = input.host()
		if (!host) {
			return
		}
		const escape = (event: KeyboardEvent): void => {
			const plain = !(
				event.altKey ||
				event.ctrlKey ||
				event.metaKey ||
				event.defaultPrevented
			)
			if (event.key === 'Escape' && plain && zoomOut()) {
				event.preventDefault()
				event.stopPropagation()
			}
		}
		host.addEventListener('keydown', escape)
		return (): void => {
			host.removeEventListener('keydown', escape)
		}
	})

	return { handFocusOver, isZoomable, noteSource, selectZoom, zoomTo }
}
