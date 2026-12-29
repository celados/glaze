// Ported from bklit-tanstack-charts (MIT) migrated/charts/heatmap/context.tsx at 9bdabac.
import type { JSX } from '@solidjs/web'

import { createContext, useContext } from 'solid-js'

import type { StyleInput } from '../style'
import type {
	HeatmapYAxisLabelFormat,
	HeatmapYAxisTickFilter,
} from './day-labels'
import type {
	HeatmapSeparatorGradient,
	HeatmapSeparatorStrokeStyle,
} from './separators'

import { cssOf } from '../style'

type HeatmapStatus = 'loading' | 'ready' | 'error'

interface HeatmapMargin {
	readonly top: number
	readonly right: number
	readonly bottom: number
	readonly left: number
}

/** Cell layout of the chart: `"fluid"` sizes square cells to the width, `"fill"` expands cells to the parent. */
type HeatmapLayout = 'fluid' | 'fill'

const HEATMAP_DEFAULT_MARGIN: HeatmapMargin = {
	bottom: 0,
	left: 40,
	right: 16,
	top: 28,
}

/** Resolved tooltip configuration for `HeatmapChart`. */
interface HeatmapTooltipConfig {
	readonly formatLabel: (count: number, date: Readonly<Date>) => string
	readonly class: string
	readonly panelStyle?: StyleInput
	readonly backgroundColor?: string
	/** Maps to native `tooltip.motion: false` (no entry/move/exit motion). */
	readonly instant: boolean
	/** bklit useDelayedTooltipData showDelay (ms, default 0): first-hover delay, applied by fixed CSS off a host var. */
	readonly showDelay: number
	/** bklit hideDelay (ms, default 120): hold after leaving a cell. */
	readonly hideDelay: number
}

/** Resolved separator styling for `HeatmapChart`. */
interface HeatmapSeparatorStyle {
	readonly strokeStyle?: HeatmapSeparatorStrokeStyle
	readonly strokeDasharray?: string
	readonly stroke?: string
	readonly strokeWidth?: number
	readonly strokeOpacity?: number
	readonly gradient?: Readonly<HeatmapSeparatorGradient>
	readonly paddingY?: number
	readonly startOffset?: number
	readonly showLabels?: boolean
	readonly labelOffset?: number
	readonly labelFormat?: (quarter: number, startDate: Readonly<Date>) => string
}

interface HeatmapYAxisConfig {
	readonly tickFilter: HeatmapYAxisTickFilter
	readonly labelFormat: HeatmapYAxisLabelFormat
	readonly rowOpacity: number | readonly number[] | undefined
}

const HEATMAP_INACTIVE_OPACITY = 0.3
const HEATMAP_INACTIVE_TRANSITION_CSS = '0.22s cubic-bezier(0.4, 0, 0.2, 1)'

interface HeatmapHoveredCell {
	readonly column: number
	readonly row: number
}

interface HeatmapTooltipData {
	readonly column: number
	readonly row: number
	readonly count: number
	readonly date: Readonly<Date>
	readonly x: number
	readonly y: number
}

interface HeatmapInteractionState {
	readonly hoveredCell: HeatmapHoveredCell | null
	readonly hoveredLegendLevel: number | null
	readonly tooltipData: HeatmapTooltipData | null
}

const EMPTY_INTERACTION: HeatmapInteractionState = {
	hoveredCell: null,
	hoveredLegendLevel: null,
	tooltipData: null,
}

/* Shared, framework-agnostic interaction store: bklit's hovered-cell / hovered-legend-level / tooltip-data state between the chart (cell focus via `onFocusChange`) and the legend (level).
 * No DOM or timer work. */
interface HeatmapHoverCoordinator {
	readonly getSnapshot: () => HeatmapInteractionState
	readonly getHoveredCell: () => HeatmapHoveredCell | null
	readonly getHoveredLegendLevel: () => number | null
	readonly getTooltipData: () => HeatmapTooltipData | null
	readonly setHoveredCell: (cell: HeatmapHoveredCell | null) => void
	readonly setHoveredLegendLevel: (level: number | null) => void
	readonly setTooltipData: (data: HeatmapTooltipData | null) => void
	/** Clears all state in a single broadcast, e.g. on pointer-leaving the chart surface. */
	readonly clearInteraction: () => void
	/** Subscribes a listener; returns the unsubscribe function. */
	readonly subscribe: (listener: () => void) => () => void
}

const sameGridPosition = (
	prev: HeatmapHoveredCell,
	next: HeatmapHoveredCell,
): boolean => prev.column === next.column && prev.row === next.row

const sameCell = (
	prev: HeatmapHoveredCell | null,
	next: HeatmapHoveredCell | null,
): boolean =>
	prev === next ||
	(prev !== null && next !== null && sameGridPosition(prev, next))

const sameTooltipData = (
	prev: HeatmapTooltipData,
	next: HeatmapTooltipData,
): boolean => sameGridPosition(prev, next) && prev.count === next.count

const sameTooltip = (
	prev: HeatmapTooltipData | null,
	next: HeatmapTooltipData | null,
): boolean =>
	prev === next ||
	(prev !== null && next !== null && sameTooltipData(prev, next))

const isBlank = (state: HeatmapInteractionState): boolean =>
	state.hoveredCell === null &&
	state.hoveredLegendLevel === null &&
	state.tooltipData === null

const createHeatmapHoverCoordinator = (): HeatmapHoverCoordinator => {
	let state = EMPTY_INTERACTION
	const listeners = new Set<() => void>()
	const commit = (next: HeatmapInteractionState): void => {
		if (next === state) return
		state = next
		for (const listener of listeners) listener()
	}
	return {
		clearInteraction: () => {
			commit(
				state === EMPTY_INTERACTION || isBlank(state)
					? state
					: EMPTY_INTERACTION,
			)
		},
		getHoveredCell: () => state.hoveredCell,
		getHoveredLegendLevel: () => state.hoveredLegendLevel,
		getSnapshot: () => state,
		getTooltipData: () => state.tooltipData,
		setHoveredCell: (cell) => {
			commit(
				sameCell(state.hoveredCell, cell)
					? state
					: { ...state, hoveredCell: cell },
			)
		},
		setHoveredLegendLevel: (level) => {
			commit(
				state.hoveredLegendLevel === level
					? state
					: { ...state, hoveredLegendLevel: level },
			)
		},
		setTooltipData: (data) => {
			commit(
				sameTooltip(state.tooltipData, data)
					? state
					: { ...state, tooltipData: data },
			)
		},
		subscribe: (listener) => {
			listeners.add(listener)
			return () => {
				listeners.delete(listener)
			}
		},
	}
}

interface HeatmapHoverStyleParams {
	readonly inactiveOpacity: number
	readonly inactiveScale: number
	readonly activeScale: number
}

const HeatmapInteractionContext = createContext<HeatmapHoverCoordinator | null>(
	null,
)

const useHeatmapCoordinatorOptional = (): HeatmapHoverCoordinator | null =>
	useContext(HeatmapInteractionContext)

const useHeatmapCoordinator = (): HeatmapHoverCoordinator => {
	const coordinator = useHeatmapCoordinatorOptional()
	if (!coordinator) {
		throw new Error(
			'Heatmap interaction components must be rendered inside <HeatmapInteractionProvider> (HeatmapChart provides one automatically).',
		)
	}
	return coordinator
}

interface HeatmapInteractionProviderProps {
	readonly children?: JSX.Element
	readonly coordinator?: HeatmapHoverCoordinator
}

/**
 * Shares hover state between a `HeatmapChart` and a `HeatmapLegend` rendered outside it, so hovering a legend level dims the cells of that level.
 * `HeatmapChart` provides one on its own when none surrounds it; add this only to link a separate legend.
 */
function HeatmapInteractionProvider(
	props: HeatmapInteractionProviderProps,
): JSX.Element {
	const ownCoordinator = createHeatmapHoverCoordinator()
	return (
		<HeatmapInteractionContext value={props.coordinator ?? ownCoordinator}>
			{props.children}
		</HeatmapInteractionContext>
	)
}

interface HeatmapInteractionBoundaryProps {
	readonly children?: JSX.Element
	readonly class?: string
	readonly style?: StyleInput
}

/**
 * Wrapper element that clears the legend hover when the pointer leaves it. Place it inside `HeatmapInteractionProvider` around the chart and the legend.
 */
// The hovered cell and tooltip mirror the renderer's focus (`onFocusChange`), which drops a pointer-owned
// focus on leave and keeps a keyboard-held one until blur, so leave never clears them here.
// The legend swatches live outside the chart surface, hence the legend level is cleared here.
function HeatmapInteractionBoundary(
	props: HeatmapInteractionBoundaryProps,
): JSX.Element {
	const coordinator = useHeatmapCoordinator()
	return (
		<div
			class={props.class}
			style={props.style ? cssOf(props.style) : undefined}
			onPointerLeave={() => {
				coordinator.setHoveredLegendLevel(null)
			}}
		>
			{props.children}
		</div>
	)
}

export {
	HEATMAP_DEFAULT_MARGIN,
	HEATMAP_INACTIVE_OPACITY,
	HEATMAP_INACTIVE_TRANSITION_CSS,
	HeatmapInteractionBoundary,
	HeatmapInteractionProvider,
	createHeatmapHoverCoordinator,
	useHeatmapCoordinatorOptional,
}
export type {
	HeatmapHoverCoordinator,
	HeatmapHoverStyleParams,
	HeatmapHoveredCell,
	HeatmapInteractionBoundaryProps,
	HeatmapInteractionProviderProps,
	HeatmapInteractionState,
	HeatmapLayout,
	HeatmapMargin,
	HeatmapSeparatorStyle,
	HeatmapStatus,
	HeatmapTooltipConfig,
	HeatmapTooltipData,
	HeatmapYAxisConfig,
}
