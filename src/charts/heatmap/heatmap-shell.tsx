// Ported from bklit-tanstack-charts (MIT) migrated/charts/heatmap/chart.tsx at 9bdabac.
// Bklit HeatmapChart on TanStack Charts: `cell`/`rect` marks on band scales, chart-level `color` scale, host-attribute hover/focus dimming (gap #31), `tooltip`, per-datum `motion` delay.
// Grid arrows: host capture keydown + `interaction.setControlledFocus` (gap #34). Custom: Less/More legend, pattern <defs> host (ResourceHost), loading label.
import type { JSX } from '@solidjs/web'
import type { ChartPoint, ChartRendererRenderContext } from '@tanstack/charts'

import { motion } from '@tanstack/charts/motion'
import {
	createEffect,
	createMemo,
	createSignal,
	createUniqueId,
	For,
	onSettled,
	Show,
	untrack,
} from 'solid-js'

import type { ChartTooltipBodyRenderContext } from '../../primitives/chart'
import type { RevealClock } from '../size/parent-size-arm'
import type { ChildTable } from '../table'
import type { HeatmapLevelStyle, HeatmapLevelStyles } from './colors'
import type { HeatmapColumn } from './columns'
import type {
	HeatmapHoverCoordinator,
	HeatmapHoveredCell,
	HeatmapMargin,
	HeatmapSeparatorStyle,
	HeatmapStatus,
	HeatmapTooltipConfig,
	HeatmapTooltipData,
	HeatmapYAxisConfig,
} from './context'
import type { CellDatum } from './definition'
import type { HeatmapScene } from './focus'
import type {
	HeatmapCellsProps,
	HeatmapChartLoadingProps,
	HeatmapChartProps,
	HeatmapSeparatorProps,
	HeatmapTooltipProps,
	HeatmapYAxisProps,
} from './heatmap-props'
import type { HeatmapEnterClock } from './motion'
import type { HeatmapSeparatorLayout } from './separators'

import {
	clearAttribute,
	raiseAttribute,
	writeAttribute,
} from '../../motion/chart/host-write'
import { Chart } from '../../primitives/chart'
import { chart as chartLook } from '../../stylex/chart'
import { useOverlayStore } from '../cartesian/focus-layer'
import { erase } from '../erased-types'
import { isNumber } from '../guards'
import { useKeyboardFocusHold } from '../keyboard-hold'
import { LoadingLabel } from '../loading-label'
import { renderPatternPreset } from '../pattern/pattern-preset-render'
import { keyHas, keyStarts } from '../renderer-dom'
import { ResourceHost } from '../resource-host'
import { useFluidWidth } from '../size/use-fluid-width'
import { cssOf } from '../style'
import { joinClasses, propsFor } from '../table'
import { useInteractionHandle, useTapFocus } from '../touch-focus'
import {
	heatmapLevelPatternId,
	heatmapLevelPatternRenderOptions,
	isHeatmapLevelPattern,
	resolveHeatmapLevelStyles,
} from './colors'
import {
	filterHeatmapColumns,
	resolveHeatmapDisplayRange,
	rotateHeatmapColumnBins,
} from './columns'
import {
	createHeatmapHoverCoordinator,
	HEATMAP_DEFAULT_MARGIN,
	HEATMAP_INACTIVE_OPACITY,
	HeatmapInteractionProvider,
	useHeatmapCoordinatorOptional,
} from './context'
import { getHeatmapDayLabels } from './day-labels'
import { buildCellData, buildHeatmapDefinition } from './definition'
import {
	formatHeatmapContributionLabel,
	formatHeatmapTooltipDate,
	formatHeatmapTooltipWeekday,
} from './format'
import { heatmapTable } from './heatmap-table'
import { isHeatmapHoverEffectEnabled } from './hover-style'
import {
	HEATMAP_DEFAULT_ENTER_DURATION_MS,
	HEATMAP_DEFAULT_ENTER_TRANSITION,
	HEATMAP_DEFAULT_LOADING_CELL_MAX_OPACITY,
	HEATMAP_DEFAULT_LOADING_CELL_RANDOMNESS,
	HEATMAP_HOVER_TRANSITION_MS,
} from './motion'
import {
	buildHeatmapSeparatorGradientStops,
	getHeatmapSeparatorLineY,
	normalizeHeatmapSeparatorConfig,
	resolveHeatmapSeparatorLayout,
} from './separators'

const MIN_RENDERABLE_DIMENSION_PX = 10
const DEFAULT_WEEK_ROW_COUNT = 7
const INITIAL_WIDTH_PX = 720
const WIDTH_EPSILON_PX = 0.5
const REVEAL_HASH_MULTIPLIER = 31
const REVEAL_HASH_MODULUS = 1_000_003
const HEATMAP_TOOLTIP_HIDE_DELAY_MS = 120

// One module-level renderer: entrance replays on mount, reduced motion honoured.
const heatmapRenderer = motion({
	initial: 'always',
	respectReducedMotion: true,
})

const SVG_STYLE = cssOf({ overflow: 'visible' })
// bklit heatmap-chart.tsx:482-497: the label box is the plot area (margin-inset), not the whole surface.
const loadingLabelBoxStyle = (
	margin: Readonly<HeatmapMargin>,
	width: number,
	height: number,
): Record<string, string> =>
	cssOf({
		height: Math.max(height - margin.top - margin.bottom, 0),
		left: margin.left,
		pointerEvents: 'none',
		position: 'absolute',
		top: margin.top,
		width: Math.max(width - margin.left - margin.right, 0),
	})

const hashSignature = (signature: string): number => {
	let hash = 0
	for (let index = 0; index < signature.length; index += 1) {
		hash =
			(hash * REVEAL_HASH_MULTIPLIER + (signature.codePointAt(index) ?? 0)) %
			REVEAL_HASH_MODULUS
	}
	return hash
}

interface HoverCssParams {
	readonly activeScale: number
	readonly inactiveOpacity: number
	readonly inactiveScale: number
	readonly showDelay: number
}

// Hover emphasis is a fixed chart.css rule set keyed on host `data-hm-hover` (cell | level) plus one scoped rule for the hovered cell or level; opacity/scale props are host CSS vars.
const hoverVars = (params: Readonly<HoverCssParams>): Record<string, string> =>
	cssOf({
		'--gc-hm-active-s': params.activeScale,
		'--gc-hm-hover-ms': `${HEATMAP_HOVER_TRANSITION_MS}ms`,
		'--gc-hm-inactive-o': params.inactiveOpacity,
		'--gc-hm-inactive-s': params.inactiveScale,
		'--gc-hm-show-delay': `${params.showDelay}ms`,
	})

type CellPoint = ChartPoint<Readonly<CellDatum>, number | string, string>

// 2-D grid steps (UPSTREAM-GAPS #34): ArrowLeft/Right move one week column on the same weekday, ArrowUp/Down one day in the column.
const GRID_STEPS: ReadonlyMap<string, readonly [number, number]> = new Map([
	['ArrowDown', [0, 1]],
	['ArrowLeft', [-1, 0]],
	['ArrowRight', [1, 0]],
	['ArrowUp', [0, -1]],
])

/** Next focusable cell from `from` along `step`, skipping ghost/missing bins; the current cell when the edge is reached (clamp). */
const gridTarget = (
	points: ReadonlyMap<string, CellPoint>,
	from: Readonly<CellDatum>,
	step: readonly [number, number],
	columnCount: number,
	rowCount: number,
): CellPoint | undefined => {
	let column = from.column + step[0]
	let row = from.row + step[1]
	while (column >= 0 && column < columnCount && row >= 0 && row < rowCount) {
		const point = points.get(`${column}-${row}`)
		if (point !== undefined) return point
		column += step[0]
		row += step[1]
	}
	return points.get(`${from.column}-${from.row}`)
}

const partialDatum = (point: CellPoint): Partial<CellDatum> | undefined =>
	erase(point.datum)

/** Focusable cell points of a scene by grid position (the `heatmap-cells-*` level groups; decorative and loading marks excluded). */
const cellPointsByGrid = (
	points: readonly CellPoint[],
): Map<string, CellPoint> => {
	const byGrid = new Map<string, CellPoint>()
	for (const point of points) {
		// A point's datum is a CellDatum, partial while a cell is still being created.
		const datum = partialDatum(point)
		if (
			point.markId.startsWith('heatmap-cells-') &&
			isNumber(datum?.column) &&
			isNumber(datum.row)
		) {
			byGrid.set(`${datum.column}-${datum.row}`, point)
		}
	}
	return byGrid
}

const HOVER_ATTR = 'data-hm-hover'
/** Raised with the first hover write and never cleared: the cell opacity/scale transition (chart.css) exists only from then on, so the entrance end cannot start one. */
const TOUCHED_ATTR = 'data-hm-touched'

interface HoverAttrsProps {
	readonly coordinator: HeatmapHoverCoordinator
	readonly host: () => HTMLElement | undefined
	readonly idPrefix: string
}

// The key `<column>-<row>:<reveal>` sits after the mark's `:` separator, so `:1-2:` never matches `:11-2:` or `:1-21:`.
function HeatmapHoverAttrs(props: HoverAttrsProps): JSX.Element {
	const [hovered, setHovered] = createSignal<HeatmapHoveredCell | null>(
		props.coordinator.getHoveredCell(),
	)
	const [level, setLevel] = createSignal<number | null>(
		props.coordinator.getHoveredLegendLevel(),
	)

	onSettled(() => {
		const coordinator = props.coordinator
		const apply = (): void => {
			const cell = coordinator.getHoveredCell()
			const legendLevel = coordinator.getHoveredLegendLevel()
			setHovered(cell)
			setLevel(legendLevel)
			const host = props.host()
			if (!host) return
			if (cell !== null) {
				raiseAttribute(host, TOUCHED_ATTR)
				writeAttribute(host, HOVER_ATTR, 'cell')
			} else if (legendLevel === null) {
				clearAttribute(host, HOVER_ATTR)
			} else {
				raiseAttribute(host, TOUCHED_ATTR)
				writeAttribute(host, HOVER_ATTR, 'level')
			}
		}
		apply()
		return coordinator.subscribe(apply)
	})

	const cssText = createMemo((): string | null => {
		const scope = `[data-gc-chart="heatmap"][data-hm-id="${props.idPrefix}"]`
		const cell = hovered()
		if (cell !== null) {
			return `${scope}[data-hm-hover="cell"] rect${keyStarts('heatmap-cells-')}${keyHas(`:${cell.column}-${cell.row}:`)}{opacity:1;transform:scale(var(--gc-hm-active-s))}`
		}
		const lvl = level()
		if (lvl === null) return null
		const own = `heatmap-cells-l${lvl}-`
		return `${scope}[data-hm-hover="level"] g${keyStarts('heatmap-cells-')}:not(${keyStarts(own)}) rect{opacity:var(--gc-hm-inactive-o);transform:scale(var(--gc-hm-inactive-s))}${scope}[data-hm-hover="level"] g${keyStarts(own)} rect{transform:scale(var(--gc-hm-active-s))}`
	})

	return <Show when={cssText()}>{(rule) => <style>{rule()}</style>}</Show>
}

const panelStyleOf = (
	config: Readonly<HeatmapTooltipConfig>,
): Record<string, string> =>
	cssOf({ backgroundColor: config.backgroundColor, ...config.panelStyle })

function HeatmapTooltipBody(props: {
	readonly context: ChartTooltipBodyRenderContext<
		Readonly<CellDatum>,
		number | string,
		string
	>
	readonly cellByKey: () => ReadonlyMap<string, CellDatum>
	readonly config: () => HeatmapTooltipConfig | null
}): JSX.Element {
	const model = createMemo(() => {
		const point = props.context.primaryPoint ?? props.context.points.at(0)
		const config = props.config()
		if (point === undefined || config === null) return null
		const datum =
			props.cellByKey().get(`${point.datum.column}-${point.datum.row}`) ??
			point.datum
		return { config, datum }
	})

	return (
		<Show when={model()}>
			{(m) => (
				<div
					class={
						m().config.class
							? `gc-tooltip-panel ${m().config.class}`
							: 'gc-tooltip-panel'
					}
					style={panelStyleOf(m().config)}
				>
					<div class="gc-tooltip-content">
						<div class="ts-gc-heatmap-tooltip-date">
							{formatHeatmapTooltipDate(m().datum.date)}
						</div>
						<div class="ts-gc-heatmap-tooltip-weekday">
							{formatHeatmapTooltipWeekday(m().datum.date)}
						</div>
						<div class="ts-gc-heatmap-tooltip-divider" />
						<div class="ts-gc-heatmap-tooltip-value">
							{m().config.formatLabel(m().datum.count, m().datum.date)}
						</div>
					</div>
				</div>
			)}
		</Show>
	)
}

interface HeatmapResourcesProps {
	readonly hasPattern: boolean
	readonly idPrefix: string
	readonly levelStyles: HeatmapLevelStyles
	readonly margin: Readonly<HeatmapMargin>
	readonly patternIdPrefix: string | undefined
	readonly separatorGradientId: string
	readonly separatorLayout: HeatmapSeparatorLayout | null
	readonly separatorSpan: Readonly<{ y1: number; y2: number }>
	readonly separatorStyle: Readonly<HeatmapSeparatorStyle> | null
}

function HeatmapResources(props: HeatmapResourcesProps): JSX.Element {
	const patternLevels = createMemo(() => {
		if (!props.hasPattern) return []
		const prefix = props.patternIdPrefix
		return props.levelStyles
			.map((style: Readonly<HeatmapLevelStyle>, level) => {
				const id = heatmapLevelPatternId(level)
				const scopedId =
					prefix !== undefined && prefix !== '' ? `${prefix}-${id}` : id
				return { level, style, scopedId }
			})
			.filter(
				({ style }) => isHeatmapLevelPattern(style) && Boolean(style.pattern),
			)
	})
	const gradientStops = createMemo(() =>
		props.separatorStyle?.gradient !== undefined &&
		props.separatorLayout !== null
			? buildHeatmapSeparatorGradientStops(
					props.separatorStyle.gradient,
					props.separatorStyle.strokeOpacity ?? 1,
				)
			: null,
	)

	return (
		<Show when={patternLevels().length > 0 || gradientStops() !== null}>
			<ResourceHost
				idPrefix={props.idPrefix}
				resources={
					<>
						<For each={patternLevels()}>
							{(entry) => {
								const { scopedId } = entry
								const preset = entry.style.pattern
								const node = preset
									? renderPatternPreset(
											preset,
											`${scopedId}-base`,
											heatmapLevelPatternRenderOptions(entry.style),
										)
									: undefined
								return (
									<Show when={node !== undefined && node !== null}>
										<>
											{node}
											<pattern
												id={scopedId}
												href={`#${scopedId}-base`}
												patternTransform={`translate(${props.margin.left} ${props.margin.top})`}
											/>
										</>
									</Show>
								)
							}}
						</For>
						<Show when={gradientStops()}>
							{(stops) => (
								<linearGradient
									id={props.separatorGradientId}
									gradientUnits="userSpaceOnUse"
									x1={0}
									x2={0}
									y1={props.margin.top + props.separatorSpan.y1}
									y2={props.margin.top + props.separatorSpan.y2}
								>
									<For each={stops()}>
										{(stop) => (
											<stop
												offset={stop.offset}
												stop-color={stop.color}
												stop-opacity={stop.opacity}
											/>
										)}
									</For>
								</linearGradient>
							)}
						</Show>
					</>
				}
			/>
		</Show>
	)
}

/** Reactive chart state passed to `HeatmapShell`'s `overlay` render function. */
export interface HeatmapChartState {
	/** Week columns drawn after `xDomain` filtering and `weekStartDay` rotation. */
	readonly data: () => readonly HeatmapColumn[]
	/** Total chart width in px. */
	readonly width: () => number
	/** Total chart height in px. */
	readonly height: () => number
	/** Inner grid width in px (including separator gutters). */
	readonly innerWidth: () => number
	/** Inner grid height in px. */
	readonly innerHeight: () => number
	/** Resolved margins around the grid in px. */
	readonly margin: () => HeatmapMargin
	/** Cell side length in px. */
	readonly binSize: () => number
	/** Gap between cells in px. */
	readonly gap: () => number
	/** Number of week columns drawn. */
	readonly columnCount: () => number
	/** Number of rows per column (7 for a week). */
	readonly rowCount: () => number
	/** Resolved five-level cell styles. */
	readonly levelStyles: () => HeatmapLevelStyles
	/** Current chart status (`"loading"`, `"ready"` or `"error"`). */
	readonly status: () => HeatmapStatus
	/** Hovered/focused cell grid coordinates, or `null`. */
	readonly hoveredCell: () => HeatmapHoveredCell | null
	/** Hovered legend level (`0..4`), or `null`. */
	readonly hoveredLegendLevel: () => number | null
	/** Active cell tooltip datum and anchor position, or `null`. */
	readonly tooltipData: () => HeatmapTooltipData | null
	/** Highlights a legend level (`0..4`), or clears it for `null`. */
	readonly setHoveredLegendLevel: (level: number | null) => void
	/** Clears hovered cell, legend level and tooltip state. */
	readonly clearInteraction: () => void
	/** Shared hover coordinator for custom legends or external interaction boundaries. */
	readonly coordinator: HeatmapHoverCoordinator
	/** The chart's host `<div>` element once mounted. */
	readonly host: () => HTMLDivElement | undefined
}

export interface HeatmapShellProps extends HeatmapChartProps {
	/** Role -> props in paint order (heatmap/heatmap-table.ts). */
	readonly table: ChildTable
	/** Custom overlay rendered inside the heatmap host with live accessors for grid metrics and interaction state.
	 * The callback runs once per mount as an owner scope. Read reactive chart accessors inside JSX or a `<Show>` condition.
	 */
	readonly overlay?: (chart: HeatmapChartState) => JSX.Element
}

/**
 * Contribution heatmap shell: a grid of week columns and weekday rows whose cells are colored by level, with entrance animation, hover dimming, a tooltip and keyboard navigation.
 * It renders an empty container on the server and draws after mount.
 */
export function HeatmapShell(props: HeatmapShellProps): JSX.Element {
	const upstream = useHeatmapCoordinatorOptional()
	const ownCoordinator = createHeatmapHoverCoordinator()
	const coordinator = upstream ?? ownCoordinator
	const idPrefix = `h${createUniqueId().replaceAll(/[^a-zA-Z0-9_-]/g, '')}`

	let container: HTMLDivElement | undefined
	const containerRef = {
		get current() {
			return container ?? null
		},
	}

	const { interaction, onRender: captureInteraction } = useInteractionHandle()
	useTapFocus(containerRef, () => interaction.current, { mode: 'press' })

	// Stamp the reveal clock right as the first fluid width resolves, before `measured` flips.
	const revealClock: RevealClock = { mountedAt: null }
	const { ready: measured, width: liveWidth } = useFluidWidth(() => container, {
		epsilon: WIDTH_EPSILON_PX,
		initialWidth: INITIAL_WIDTH_PX,
		onReady: () => {
			if (revealClock.mountedAt === null) {
				revealClock.mountedAt = performance.now()
			}
		},
	})

	const status = () => props.status ?? 'ready'
	const layout = () => props.layout ?? 'fluid'
	const binSize = () => props.binSize ?? 0
	const gap = () => props.gap ?? 2
	const weekStartDay = () => props.weekStartDay ?? 0
	const animationDuration = () =>
		props.animationDuration ?? HEATMAP_DEFAULT_ENTER_DURATION_MS
	const enterTransition = () =>
		props.enterTransition ?? HEATMAP_DEFAULT_ENTER_TRANSITION
	const enterStaggerScale = () => props.enterStaggerScale ?? 1
	const revealSignature = () => props.revealSignature ?? ''
	const loadingCellMaxOpacity = () =>
		props.loadingCellMaxOpacity ?? HEATMAP_DEFAULT_LOADING_CELL_MAX_OPACITY
	const loadingCellRandomness = () =>
		props.loadingCellRandomness ?? HEATMAP_DEFAULT_LOADING_CELL_RANDOMNESS
	const animate = () => props.animate ?? true
	const showLoadingCells = () => props.showLoadingCells ?? true

	// UPSTREAM-GAPS #12: first paint and group joins get no per-datum enter, so cells join on a second commit (loading -> ready re-seeds the same way).
	const readyToEnter = createMemo(() => measured() && status() === 'ready')
	const [cellsEntered, setCellsEntered] = createSignal(() => {
		readyToEnter()
		return false
	})
	createEffect(readyToEnter, (ready) => {
		if (!ready) return undefined
		let cancelled = false
		queueMicrotask(() => {
			if (!cancelled) setCellsEntered(true)
		})
		return () => {
			cancelled = true
		}
	})

	// Table lookups (role -> props).
	const cellsProps = createMemo(
		() => propsFor<HeatmapCellsProps>(props.table, 'heatmapCells')[0],
	)
	const hasXAxis = createMemo(() => props.table.has('heatmapXAxis'))
	const yAxisProps = createMemo(
		() => propsFor<HeatmapYAxisProps>(props.table, 'heatmapYAxis')[0],
	)
	const hasYAxis = createMemo(() => yAxisProps() !== undefined)
	const tooltipProps = createMemo(
		() => propsFor<HeatmapTooltipProps>(props.table, 'heatmapTooltip')[0],
	)
	const separatorProps = createMemo(
		() => propsFor<HeatmapSeparatorProps>(props.table, 'heatmapSeparator')[0],
	)

	const margin = createMemo((): HeatmapMargin => ({
		bottom: props.margin?.bottom ?? HEATMAP_DEFAULT_MARGIN.bottom,
		left: props.margin?.left ?? HEATMAP_DEFAULT_MARGIN.left,
		right: props.margin?.right ?? HEATMAP_DEFAULT_MARGIN.right,
		top: props.margin?.top ?? HEATMAP_DEFAULT_MARGIN.top,
	}))

	const yAxis = createMemo((): HeatmapYAxisConfig => {
		const y = yAxisProps()
		return {
			labelFormat: y?.labelFormat ?? 'full',
			rowOpacity: y?.rowOpacity,
			tickFilter: y?.tickFilter ?? 'odd',
		}
	})

	const separatorConfig = createMemo(() => {
		const sep = separatorProps()
		return (
			props.columnSeparators ??
			normalizeHeatmapSeparatorConfig(
				sep === undefined
					? undefined
					: { every: sep.every, groupBy: sep.groupBy, spacing: sep.spacing },
			) ??
			undefined
		)
	})

	const separatorStyle = createMemo((): HeatmapSeparatorStyle | null => {
		const sep = separatorProps()
		if (sep === undefined) return null
		return {
			gradient: sep.gradient,
			labelFormat: sep.labelFormat,
			labelOffset: sep.labelOffset,
			paddingY: sep.paddingY,
			showLabels: sep.showLabels,
			startOffset: sep.startOffset,
			stroke: sep.stroke,
			strokeDasharray: sep.strokeDasharray,
			strokeOpacity: sep.strokeOpacity,
			strokeStyle: sep.strokeStyle,
			strokeWidth: sep.strokeWidth,
		}
	})

	const tooltipConfig = createMemo((): HeatmapTooltipConfig | null => {
		const tt = tooltipProps()
		if (tt === undefined) return null
		return {
			backgroundColor: tt.backgroundColor,
			class: tt.class ?? '',
			formatLabel: tt.formatLabel ?? formatHeatmapContributionLabel,
			hideDelay: tt.hideDelay ?? HEATMAP_TOOLTIP_HIDE_DELAY_MS,
			instant: tt.instant ?? false,
			panelStyle: tt.panelStyle,
			showDelay: tt.showDelay ?? 0,
		}
	})

	// Column model.
	const columns = createMemo(() =>
		rotateHeatmapColumnBins(
			filterHeatmapColumns(props.data, props.xDomain),
			weekStartDay(),
		),
	)
	const normalizedSeparator = createMemo(() =>
		normalizeHeatmapSeparatorConfig(separatorConfig()),
	)
	const separatorLayout = createMemo(() =>
		resolveHeatmapSeparatorLayout(normalizedSeparator(), columns()),
	)
	const resolvedLevelStyles = createMemo(() =>
		resolveHeatmapLevelStyles(props.levelColors, props.levelStyles),
	)
	const hasPattern = createMemo(() =>
		resolvedLevelStyles().some((style) => isHeatmapLevelPattern(style)),
	)

	// Metrics.
	const metrics = createMemo(() => {
		const cols = columns()
		const m = margin()
		const sepLayout = separatorLayout()
		const rowCount = cols[0]?.bins.length ?? DEFAULT_WEEK_ROW_COUNT
		const columnCount = cols.length
		const gutterTotal = sepLayout
			? sepLayout.atColumns.length * sepLayout.spacing
			: 0
		const explicitBinSize = binSize() > 0 ? binSize() : undefined
		const cellSize =
			explicitBinSize ??
			Math.max(
				(liveWidth() - m.left - m.right - gutterTotal) /
					Math.max(columnCount, 1),
				0,
			)
		const innerWidth = columnCount * cellSize + gutterTotal
		const innerHeight = rowCount * cellSize
		const chartHeight = m.top + innerHeight + m.bottom
		const chartWidth =
			explicitBinSize !== undefined && layout() === 'fluid'
				? m.left + innerWidth + m.right
				: liveWidth()
		const isRenderable =
			chartWidth >= MIN_RENDERABLE_DIMENSION_PX &&
			chartHeight >= MIN_RENDERABLE_DIMENSION_PX
		return {
			cellSize,
			chartHeight,
			chartWidth,
			columnCount,
			innerHeight,
			innerWidth,
			isRenderable,
			rowCount,
		}
	})

	// Cell model.
	const dayLabels = createMemo(() => getHeatmapDayLabels(weekStartDay()))
	const displayRange = createMemo(() =>
		(cellsProps()?.hideGhostCells ?? true)
			? resolveHeatmapDisplayRange(columns())
			: undefined,
	)
	const cellData = createMemo(() =>
		buildCellData({
			cellSize: metrics().cellSize,
			columns: columns(),
			dayLabels: dayLabels(),
			displayRange: displayRange(),
			layout: separatorLayout(),
		}),
	)
	const cellByKey = createMemo(
		() =>
			new Map(
				cellData().map((datum) => [`${datum.column}-${datum.row}`, datum]),
			),
	)

	const patternIdPrefix = () => (hasPattern() ? `${idPrefix}-hm` : undefined)
	const interactive = () => cellsProps()?.interactive ?? true
	const animateCells = () => animate() && animationDuration() > 0
	const separatorGradientId = `${idPrefix}-hm-sep`
	const separatorSpan = createMemo(() => {
		const sep = separatorStyle()
		return getHeatmapSeparatorLineY({
			innerHeight: metrics().innerHeight,
			marginTop: margin().top,
			paddingY: sep?.paddingY,
			startOffset: sep?.startOffset,
		})
	})
	const revealEpoch = createMemo(() => hashSignature(revealSignature()))

	// One entrance clock per reveal: survives the definition rebuilds a layout change (font swap) causes mid-entrance.
	let backdate = true
	const enterClock = createMemo((): HeatmapEnterClock => {
		void revealEpoch()
		return {
			at: null,
			origin: () => {
				const first = backdate
				backdate = false
				return first ? revealClock.mountedAt : null
			},
		}
	})

	// Native focus plumbing: scene capture, hover/tooltip publishing, legend release, and the 2-D grid arrows.
	let sceneRef: HeatmapScene | null = null
	const getScene = (): HeatmapScene | null => sceneRef
	let focusedRef: CellPoint | null = null
	let gridCache: {
		points: readonly CellPoint[] | null
		byGrid: Map<string, CellPoint>
	} = { byGrid: new Map(), points: null }
	let gridFocusActive = false

	const handleRender = (
		context: ChartRendererRenderContext<never, never, never>,
	): void => {
		captureInteraction(context)
		sceneRef = context.scene
	}

	const holdFocus = useKeyboardFocusHold(
		containerRef,
		() => interaction.current,
	)
	const handleFocusChange = (point: CellPoint | null): void => {
		holdFocus(erase(point))
		focusedRef = point
		if (!untrack(interactive)) return
		if (point === null) {
			coordinator.setHoveredCell(null)
			coordinator.setTooltipData(null)
			return
		}
		const { datum } = point
		coordinator.setHoveredLegendLevel(null)
		coordinator.setHoveredCell({ column: datum.column, row: datum.row })
		coordinator.setTooltipData({
			column: datum.column,
			count: datum.count,
			date: datum.date,
			row: datum.row,
			x: point.x,
			y: point.y,
		})
	}

	// Legend enter clears the hovered cell and its tooltip; capture-phase keydown drives 2-D grid arrows; focusout clears controlled focus.
	onSettled(() => {
		const unsub = coordinator.subscribe(() => {
			if (focusedRef !== null && coordinator.getHoveredLegendLevel() !== null) {
				interaction.current?.setControlledFocus(null)
			}
		})
		const el = container
		if (!el) return unsub

		const handleKeyDownCapture = (event: KeyboardEvent): void => {
			const step = GRID_STEPS.get(event.key)
			const current = focusedRef
			const controller = interaction.current
			const scene = sceneRef
			const modified =
				event.altKey || event.ctrlKey || event.metaKey || event.shiftKey
			const blocked = modified || !untrack(interactive) || step === undefined
			const missing = current === null || controller === null || scene === null
			if (blocked || missing) return
			if (gridCache.points !== scene.points) {
				gridCache = {
					byGrid: cellPointsByGrid(scene.points),
					points: scene.points,
				}
			}
			const { columnCount, rowCount } = untrack(metrics)
			const target = gridTarget(
				gridCache.byGrid,
				current.datum,
				step,
				columnCount,
				rowCount,
			)
			if (target === undefined) return
			event.preventDefault()
			event.stopPropagation()
			gridFocusActive = true
			holdFocus.markKeyboard()
			controller.setControlledFocus(erase(target))
		}

		// Controlled focus is not keyboard-owned, so the renderer's focusout clear skips it: focusout clears it here.
		const handleFocusOut = (event: FocusEvent): void => {
			if (
				!gridFocusActive ||
				(event.relatedTarget instanceof Node &&
					el.contains(event.relatedTarget))
			) {
				return
			}
			gridFocusActive = false
			interaction.current?.setControlledFocus(null)
		}

		el.addEventListener('keydown', handleKeyDownCapture, true)
		el.addEventListener('focusout', handleFocusOut)
		return () => {
			unsub()
			el.removeEventListener('keydown', handleKeyDownCapture, true)
			el.removeEventListener('focusout', handleFocusOut)
		}
	})

	const releaseGridFocus = (): void => {
		gridFocusActive = false
	}

	const definition = createMemo(() => {
		const m = metrics()
		const cp = cellsProps()
		const tt = tooltipConfig()
		const curStatus = status()
		const animCells = animateCells()
		return buildHeatmapDefinition({
			animateCells: animCells,
			animationDuration: animationDuration(),
			cellData: cellData(),
			cellSize: m.cellSize,
			columns: columns(),
			cornerRadius: cp?.cornerRadius ?? 2,
			dayLabels: dayLabels(),
			enterClock: enterClock(),
			enterStaggerScale: enterStaggerScale(),
			enterTransition: enterTransition(),
			gap: gap(),
			getScene,
			innerWidth: m.innerWidth,
			interactive: interactive(),
			layout: separatorLayout(),
			levelStyles: resolvedLevelStyles(),
			loadingCellRandomness: loadingCellRandomness(),
			loadingShimmer: animate() && showLoadingCells(),
			margin: margin(),
			patternIdPrefix: patternIdPrefix(),
			revealEpoch: revealEpoch(),
			revealKey: revealSignature(),
			rowOpacity: cp?.rowOpacity,
			seedOnly: animCells && !cellsEntered() && curStatus === 'ready',
			separator: separatorStyle(),
			separatorGradientId,
			separatorSpan: separatorSpan(),
			showXAxis: hasXAxis(),
			showYAxis: hasYAxis(),
			status: curStatus,
			tooltipClassName: '',
			tooltipEnabled: tt !== null,
			tooltipHideDelay: tt?.hideDelay ?? HEATMAP_TOOLTIP_HIDE_DELAY_MS,
			tooltipInstant: tt?.instant ?? false,
			yAxis: yAxis(),
		})
	})

	const renderTooltipBody = (
		context: ChartTooltipBodyRenderContext<
			Readonly<CellDatum>,
			number | string,
			string
		>,
	): JSX.Element => (
		<HeatmapTooltipBody
			cellByKey={cellByKey}
			config={tooltipConfig}
			context={context}
		/>
	)

	const containerStyle = createMemo(() =>
		cssOf({
			'--gc-hm-load-max': loadingCellMaxOpacity(),
			aspectRatio:
				(props.aspectRatio ?? '').length > 0 ? props.aspectRatio : undefined,
			height: '100%',
			position: 'relative',
			width: '100%',
		}),
	)

	const hoverEmphasis = createMemo(() => {
		const cp = cellsProps()
		const tt = tooltipConfig()
		const activeScale = cp?.activeScale ?? 1
		const inactiveOpacity = cp?.inactiveOpacity ?? HEATMAP_INACTIVE_OPACITY
		const inactiveScale = cp?.inactiveScale ?? 1
		const showDelay = tt?.showDelay ?? 0
		return {
			hoverEffect: isHeatmapHoverEffectEnabled({
				activeScale,
				inactiveOpacity,
				inactiveScale,
			}),
			hoverStyle: hoverVars({
				activeScale,
				inactiveOpacity,
				inactiveScale,
				showDelay,
			}),
		}
	})

	const surfaceStyle = createMemo(() =>
		interactive()
			? { ...containerStyle(), ...hoverEmphasis().hoverStyle }
			: containerStyle(),
	)
	const innerStyle = createMemo(() =>
		cssOf({ marginBottom: -gap() / 2, position: 'relative' }),
	)
	const look = chartLook()
	const createChartState = (): HeatmapChartState => {
		const interactionState = useOverlayStore({
			get: coordinator.getSnapshot,
			subscribe: coordinator.subscribe,
		})
		return {
			data: columns,
			width: () => metrics().chartWidth,
			height: () => metrics().chartHeight,
			innerWidth: () => metrics().innerWidth,
			innerHeight: () => metrics().innerHeight,
			margin,
			binSize: () => metrics().cellSize,
			gap,
			columnCount: () => metrics().columnCount,
			rowCount: () => metrics().rowCount,
			levelStyles: resolvedLevelStyles,
			status,
			hoveredCell: () => interactionState().hoveredCell,
			hoveredLegendLevel: () => interactionState().hoveredLegendLevel,
			tooltipData: () => interactionState().tooltipData,
			setHoveredLegendLevel: coordinator.setHoveredLegendLevel,
			clearInteraction: coordinator.clearInteraction,
			coordinator,
			host: () => container,
		}
	}

	const Surface = () => (
		<div
			class={joinClasses(look.class, props.class)}
			data-gc-chart="heatmap"
			data-hm-id={idPrefix}
			data-slot="chart"
			ref={(el) => {
				container = el
			}}
			style={surfaceStyle()}
			onPointerMove={releaseGridFocus}
		>
			<Show
				when={
					measured() && metrics().isRenderable && cellsProps() !== undefined
				}
			>
				<div style={innerStyle()}>
					<Chart
						ariaDescription={
							props.ariaDescription ?? cellsProps()?.ariaDescription
						}
						ariaLabel={
							props.ariaLabel ?? cellsProps()?.ariaLabel ?? 'Heatmap chart'
						}
						class="ts-gc-heatmap-svg"
						definition={definition()}
						height={metrics().chartHeight + gap() / 2}
						idPrefix={idPrefix}
						initialWidth={liveWidth()}
						onFocusChange={handleFocusChange}
						onRender={erase(handleRender)}
						renderer={heatmapRenderer}
						renderTooltipBody={renderTooltipBody}
						style={SVG_STYLE}
						width={metrics().chartWidth}
					/>
					<HeatmapResources
						hasPattern={hasPattern()}
						idPrefix={idPrefix}
						levelStyles={resolvedLevelStyles()}
						margin={margin()}
						patternIdPrefix={patternIdPrefix()}
						separatorGradientId={separatorGradientId}
						separatorLayout={separatorLayout()}
						separatorSpan={separatorSpan()}
						separatorStyle={separatorStyle()}
					/>
					<Show
						when={
							status() === 'loading' && (props.loadingLabel ?? '').trim() !== ''
						}
					>
						<div
							class="ts-gc-heatmap-loading-box"
							style={loadingLabelBoxStyle(
								margin(),
								metrics().chartWidth,
								metrics().chartHeight,
							)}
						>
							<LoadingLabel text={props.loadingLabel ?? ''} />
						</div>
					</Show>
					<Show when={interactive() && hoverEmphasis().hoverEffect}>
						<HeatmapHoverAttrs
							coordinator={coordinator}
							host={() => container}
							idPrefix={idPrefix}
						/>
					</Show>
				</div>
			</Show>
			<Show when={props.overlay} keyed>
				{(renderOverlay) => renderOverlay(createChartState())}
			</Show>
		</div>
	)

	return (
		<Show when={upstream === null} fallback={<Surface />}>
			<HeatmapInteractionProvider coordinator={coordinator}>
				<Surface />
			</HeatmapInteractionProvider>
		</Show>
	)
}

// Skeleton columns mirror the target with zeroed counts.
const generateHeatmapSkeletonFromTarget = (
	target: readonly Readonly<HeatmapColumn>[],
): HeatmapColumn[] =>
	target.map((column: Readonly<HeatmapColumn>) => ({
		bin: column.bin,
		bins: column.bins.map((bin) => ({
			bin: bin.bin,
			count: 0,
			date: bin.date,
		})),
	}))

/** A ready-made loading state: a skeleton grid shaped like `data`, with a shimmer and a centered label. */
export function HeatmapChartLoading(
	props: HeatmapChartLoadingProps,
): JSX.Element {
	const skeletonData = createMemo(() =>
		generateHeatmapSkeletonFromTarget(props.data),
	)
	const mutableXDomain = createMemo((): [Date, Date] | undefined =>
		props.xDomain === undefined
			? undefined
			: [props.xDomain[0], props.xDomain[1]],
	)
	const table = createMemo(() =>
		heatmapTable({
			cells: { cornerRadius: props.cornerRadius ?? 2, interactive: false },
			xAxis: true,
			yAxis: true,
		}),
	)
	return (
		<HeatmapShell
			class={props.class ?? ''}
			data={skeletonData()}
			gap={props.gap ?? 2}
			loadingLabel={props.label ?? 'Loading'}
			margin={props.margin}
			status="loading"
			table={table()}
			xDomain={mutableXDomain()}
		/>
	)
}
