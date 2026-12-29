// Ported from bklit-tanstack-charts (MIT) migrated/charts/kit/polar/polar-hover.ts at 9bdabac.
// Shared plumbing for PieChart and RingChart: the hover source, native focus bridge and annulus focus strategy.
// The native focus engine is the single hover source (pointer and keyboard); a controlled `hoveredIndex` overrides the store.
import type { ChartFocusStrategy, ChartPoint } from '@tanstack/charts'

import { createEffect, createSignal, onSettled } from 'solid-js'

import { readHoverIndex, writeHoverIndex } from '../../motion/chart/host-write'
import { TAU } from './tau'

/** Pub/sub hover index consumed by the center stats and the public hover hooks. */
interface HoverSource {
	readonly getHovered: () => number | null
	readonly setHovered: (index: number | null) => void
	readonly subscribe: (listener: () => void) => () => void
}

type HoverReader = Readonly<Pick<HoverSource, 'getHovered' | 'subscribe'>>

const createHoverSource = (): HoverSource => {
	let current: number | null = null
	const listeners = new Set<() => void>()
	return {
		getHovered: () => current,
		setHovered: (next) => {
			if (next === current) {
				return
			}
			current = next
			for (const listener of listeners) {
				listener()
			}
		},
		subscribe: (listener) => {
			listeners.add(listener)
			return () => {
				listeners.delete(listener)
			}
		},
	}
}

/** The hovered index as a signal, following the source once the component has settled. The commit lands in the flush after the pointer task, as bklit's setState did. */
const useHoverIndex = (source: HoverReader): (() => number | null) => {
	const [index, setIndex] = createSignal<number | null>(source.getHovered())
	onSettled(() => {
		const sync = (): void => {
			setIndex(source.getHovered())
		}
		sync()
		return source.subscribe(sync)
	})
	return index
}

/** Mirrors the hover index onto the host as `data-hover` imperatively (no render); static CSS keys off it. `onChange` runs right after the write
 * (same task, before paint) so a spring driver can retarget from live state; it is read at each change, so it may follow a memo. */
const useHostHoverAttr = (
	source: HoverReader,
	host: () => HTMLElement | undefined,
	enabled: () => boolean,
	maxIndex: number,
	onChange?: () =>
		| ((
				host: HTMLElement,
				previous: number | null,
				next: number | null,
		  ) => void)
		| undefined,
): void => {
	let last: number | null = null
	const apply = (): void => {
		const el = host()
		if (!el) {
			return
		}
		const raw = enabled() ? source.getHovered() : null
		const index = raw === null || raw >= maxIndex ? null : raw
		if (index === last) {
			return
		}
		const previous = readHoverIndex(el)
		last = index
		writeHoverIndex(el, index)
		onChange?.()?.(el, previous, index)
	}
	onSettled(() => {
		apply()
		return source.subscribe(apply)
	})
	// `enabled` turning off clears the attribute, turning on restores it.
	createEffect(enabled, apply)
}

interface PolarHoverOptions<TDatum> {
	readonly indexOf: (datum: TDatum) => number
	readonly hoveredIndex: () => number | null | undefined
	readonly onHoverChange: () => ((index: number | null) => void) | undefined
}

interface PolarHover<TDatum> {
	readonly source: HoverSource
	readonly handleFocusChange: (
		point: ChartPoint<TDatum, number, number> | null,
	) => void
}

/** The hover source of a pie or ring chart and its native focus bridge; a controlled `hoveredIndex` overrides what the engine reports. */
const usePolarHover = <TDatum>(
	options: Readonly<PolarHoverOptions<TDatum>>,
): PolarHover<TDatum> => {
	const { hoveredIndex, onHoverChange, indexOf } = options
	const source = createHoverSource()
	createEffect(hoveredIndex, (controlled) => {
		if (controlled !== undefined) {
			source.setHovered(controlled)
		}
	})
	const handleFocusChange = (
		point: ChartPoint<TDatum, number, number> | null,
	): void => {
		const next = point === null ? null : indexOf(point.datum)
		if (hoveredIndex() === undefined) {
			source.setHovered(next)
		}
		onHoverChange()?.(next)
	}
	return { handleFocusChange, source }
}

// Annulus focus: the nearest-point resolution drops focus for thin rings or pop-outs, so the static sectors are hit-tested instead.
interface AnnulusTarget {
	readonly index: number
	readonly innerRadius: number
	readonly outerRadius: number
	readonly startAngle: number
	readonly endAngle: number
}

interface AnnularFocusOptions<TDatum> {
	readonly center: number
	readonly targets: readonly AnnulusTarget[]
	readonly indexOf: (datum: TDatum) => number
	/** Points that take part in focus (excludes underlay marks). */
	readonly focusable: (point: ChartPoint<TDatum, number, number>) => boolean
	/** Points keyboard navigation steps through (one per index). */
	readonly navigable: (point: ChartPoint<TDatum, number, number>) => boolean
	/** Hover-scale of a target while `hovered` is the focused index (the painted ring scales about the centre, so its hit area does too). */
	readonly scaleOf?: (index: number, hovered: number | null) => number
	readonly hovered?: () => number | null
}

const EDGE_EPSILON = 1e-9

const insideSector = (
	target: Readonly<AnnulusTarget>,
	radius: number,
	angle: number,
): boolean => {
	if (radius < target.innerRadius || radius > target.outerRadius) {
		return false
	}
	// The apex belongs to every sector (each painted path runs through it); the angle there is undefined.
	if (radius < EDGE_EPSILON) {
		return true
	}
	const sweep = target.endAngle - target.startAngle
	if (sweep >= TAU) {
		return true
	}
	const wrapped = (((angle - target.startAngle) % TAU) + TAU) % TAU
	// A pointer on a shared edge counts as inside both neighbours (SVG fill hit-testing is edge-inclusive); float noise must not decide.
	const offset = wrapped > TAU - EDGE_EPSILON ? 0 : wrapped
	return offset <= sweep + EDGE_EPSILON
}

const createAnnularFocus = <TDatum>(
	options: Readonly<AnnularFocusOptions<TDatum>>,
): ChartFocusStrategy<TDatum, number, number> => {
	const { center, targets, indexOf, focusable, navigable, scaleOf, hovered } =
		options
	type Point = ChartPoint<TDatum, number, number>
	// The engine passes the same `points` array until the scene changes: bucket once per array, so a move does not filter every point.
	let bucketed: readonly Point[] | null = null
	let buckets = new Map<number, Point[]>()
	const ofIndex = (points: readonly Point[], index: number): Point[] => {
		if (bucketed !== points) {
			buckets = new Map()
			for (const point of points) {
				if (!focusable(point)) {
					continue
				}
				const key = indexOf(point.datum)
				const bucket = buckets.get(key)
				if (bucket) {
					bucket.push(point)
				} else {
					buckets.set(key, [point])
				}
			}
			bucketed = points
		}
		return buckets.get(index)?.slice() ?? []
	}
	// Later targets paint on top; test them first.
	const reversed = [...targets].reverse()
	return {
		group: (points, { point }) => ofIndex(points, indexOf(point.datum)),
		navigation: (points) =>
			points
				.filter(navigable)
				.sort((left, right) => indexOf(left.datum) - indexOf(right.datum)),
		resolve: (points, { x, y }) => {
			const dx = x - center
			const dy = y - center
			const radius = Math.hypot(dx, dy)
			const angle = Math.atan2(dx, -dy)
			const current = hovered?.() ?? null
			for (const target of reversed) {
				const scale = scaleOf ? scaleOf(target.index, current) : 1
				const scaled =
					scale === 1
						? target
						: {
								...target,
								innerRadius: target.innerRadius * scale,
								outerRadius: target.outerRadius * scale,
							}
				if (insideSector(scaled, radius, angle)) {
					return ofIndex(points, target.index)
				}
			}
			return []
		},
	}
}

export {
	createAnnularFocus,
	createHoverSource,
	useHoverIndex,
	useHostHoverAttr,
	usePolarHover,
}
export type { AnnulusTarget, HoverSource }
