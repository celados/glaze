// Ported from bklit-tanstack-charts (MIT) migrated/charts/sunburst/hover-grow.ts at 9bdabac.
import type { ChartCursorController, ChartPoint } from '@tanstack/charts'

import {
	createEffect,
	createMemo,
	createSignal,
	onSettled,
	untrack,
} from 'solid-js'

import type { ArcDatum } from './arcs'
import type { SunburstHoverStore } from './context'
import type { SectorPush } from './push'
import type { SunburstNativeNode } from './sunburst-mark'

import {
	clearAttribute,
	raiseAttribute,
	writeAttribute,
} from '../../motion/chart/host-write'
import { createSunburstHoverStore } from './context'
import { setFlag, writePush } from './push'

// bklit's emphasis (dim unrelated sectors, step the hovered path aside) is CSS on the host's `data-bk-pop` and `data-bk-path` plus a flag on the sectors it exempts (chart.css),
// because the renderer does not paint native states during a zoom motion but never touches the host. Sector classes (`bk-sb-a<i>`) persist.

interface HoverState {
	/** Hover lives in a store (not root Solid state): the root never rebuilds on hover. Leaves subscribe; label visibility is mirrored onto the DOM by useHoverGrow. */
	readonly hoverStore: SunburstHoverStore
	readonly isHoverControlled: () => boolean
	readonly hoveredArc: () => ArcDatum | null
	readonly liveHoveredArc: () => ArcDatum | null
	readonly setHoveredArcIndex: (index: number | null) => void
}

export const useHoverState = (
	arcs: () => readonly ArcDatum[],
	hoveredIndexProp: () => number | null | undefined,
	onHoverChange: () => ((index: number | null) => void) | undefined,
): HoverState => {
	const hoverStore = createSunburstHoverStore()
	hoverStore.arcs.current = untrack(arcs)
	createEffect(arcs, (nextArcs) => {
		hoverStore.arcs.current = nextArcs
	})

	const isHoverControlled = createMemo(() => hoveredIndexProp() !== undefined)

	const setHoveredArcIndex = (index: number | null): void => {
		if (untrack(isHoverControlled)) {
			untrack(onHoverChange)?.(index)
		} else {
			hoverStore.commit(index)
		}
	}
	hoverStore.request.current = setHoveredArcIndex

	const hoveredArc = createMemo(() => {
		const idx = hoveredIndexProp()
		return idx === undefined || idx === null ? null : (arcs()[idx] ?? null)
	})

	createEffect(
		() => ({
			controlled: isHoverControlled(),
			index: hoveredIndexProp() ?? null,
		}),
		({ controlled, index }) => {
			if (controlled) {
				hoverStore.commit(index)
			}
		},
	)

	const [liveIndex, setLiveIndex] = createSignal<number | null>(
		hoverStore.getIndex(),
	)
	onSettled(() => {
		setLiveIndex(hoverStore.getIndex())
		return hoverStore.subscribe(() => {
			setLiveIndex(hoverStore.getIndex())
		})
	})
	const liveHoveredArc = createMemo(() => {
		const idx = liveIndex()
		return idx === null ? null : (arcs()[idx] ?? null)
	})

	return {
		hoverStore,
		hoveredArc,
		isHoverControlled,
		liveHoveredArc,
		setHoveredArcIndex,
	}
}

/** A controlled hoveredIndex addresses the sector through the native cursor controller, so dimming/pop follow it. */
export const useControlledCursor = (
	controller: ChartCursorController<number, number>,
	registry: ReadonlyMap<string, ChartPoint<SunburstNativeNode, number, number>>,
	hoveredArcId: () => string | null,
	isHoverControlled: () => boolean,
	definition: () => unknown,
): void => {
	createEffect(
		() => ({
			controlled: isHoverControlled(),
			def: definition(),
			id: hoveredArcId(),
		}),
		({ controlled, id }) => {
			if (!controlled) {
				return
			}
			const point = id === null ? undefined : registry.get(id)
			if (point === undefined) {
				controller.setState(null)
				return
			}
			controller.setState({
				anchor: 'value',
				origin: {
					datumIndex: point.datumIndex,
					key: point.key,
					markId: point.markId,
				},
				pinned: false,
				source: 'pointer',
				value: { x: point.xValue, y: point.yValue },
			})
		},
	)
}

const FLAGS = [
	['a', 'data-bk-d'],
	['a', 'data-bk-p'],
	['p', 'data-bk-p'],
	['l', 'data-bk-r'],
] as const

interface HoverGrowInput {
	readonly host: () => HTMLElement | undefined
	readonly hoverStore: SunburstHoverStore
	readonly arcs: () => readonly ArcDatum[]
	readonly maxDepth: () => number
	readonly focusDepth: () => number
	readonly hoverPop: () => number
	readonly pushes: ReadonlyMap<string, SectorPush>
	/** The scene is rebuilt, so the hover is re-applied to the new sectors. */
	readonly definition: () => unknown
	/** Written with the arcs on the hovered path, for the zoom's snap (zoom.ts). */
	readonly hoverPathRef: { current: readonly number[] }
}

/** bklit drops unrelated sectors' labels the instant one is hovered: the host carries `data-bk-hov` and flags the related labels (chart.css rules are fixed),
 * and the same pass publishes the hover push (push.ts) as per-arc CSS vars. No render, no rebuild. */
export const useHoverGrow = (input: Readonly<HoverGrowInput>): void => {
	createEffect(
		() => ({
			arcs: input.arcs(),
			def: input.definition(),
			focusDepth: input.focusDepth(),
			hoverPop: input.hoverPop(),
			maxDepth: input.maxDepth(),
		}),
		({ arcs, focusDepth, hoverPop, maxDepth }) => {
			const apply = (): void => {
				const host = input.host()
				if (!host) {
					return
				}
				const index = input.hoverStore.getIndex()
				const arc = index === null ? null : (arcs[index] ?? null)
				writePush(host, {
					arcs,
					focusDepth,
					hovered: arc,
					maxDepth,
					popOut: hoverPop,
					sectors: input.pushes,
				})
				if (arc === null) {
					for (const [kind, name] of FLAGS) {
						setFlag(host, kind, name, [])
					}
					clearAttribute(host, 'data-bk-pop')
					clearAttribute(host, 'data-bk-path')
					clearAttribute(host, 'data-bk-hov')
					return
				}
				const path: number[] = []
				const below: number[] = []
				for (const other of arcs) {
					if (other.id === arc.id || arc.id.startsWith(`${other.id} / `)) {
						path.push(other.arcIndex)
					} else if (other.id.startsWith(`${arc.id} / `)) {
						below.push(other.arcIndex)
					}
				}
				input.hoverPathRef.current = path
				clearAttribute(host, 'data-bk-snap')
				setFlag(host, 'a', 'data-bk-s', [])
				setFlag(host, 'a', 'data-bk-d', below)
				setFlag(host, 'a', 'data-bk-p', path)
				setFlag(host, 'p', 'data-bk-p', path)
				setFlag(host, 'l', 'data-bk-r', [...path, ...below])
				writeAttribute(host, 'data-bk-pop', String(arc.arcIndex))
				writeAttribute(host, 'data-bk-path', path.join(' '))
				raiseAttribute(host, 'data-bk-hov')
			}
			apply()
			return input.hoverStore.subscribe(apply)
		},
	)
}
