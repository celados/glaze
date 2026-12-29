// Ported from bklit-tanstack-charts (MIT) migrated/charts/heatmap/legend.tsx at 9bdabac.
import type { JSX } from '@solidjs/web'

import {
	createMemo,
	createSignal,
	createUniqueId,
	For,
	onSettled,
	Show,
} from 'solid-js'

import type { HeatmapLevelStyle, HeatmapLevelStyles } from './colors'
import type {
	HeatmapHoverCoordinator,
	HeatmapHoverStyleParams,
} from './context'

import { chart as chartLook } from '../../stylex/chart'
import { renderPatternPreset } from '../pattern/pattern-preset-render'
import { cssOf } from '../style'
import { joinClasses } from '../table'
import {
	defaultHeatmapColorScale,
	heatmapLevelPatternId,
	heatmapLevelPatternRenderOptions,
	isHeatmapLevelPattern,
} from './colors'
import {
	HEATMAP_INACTIVE_OPACITY,
	HEATMAP_INACTIVE_TRANSITION_CSS,
	useHeatmapCoordinatorOptional,
} from './context'
import { getHeatmapContributionLevel } from './contribution-level'
import {
	isHeatmapHoverEffectEnabled,
	resolveHeatmapHoverStyle,
} from './hover-style'
import { buildHeatmapLegendGradient } from './legend-gradient'

const HEATMAP_LEGEND_HIGH_LEVEL = 3
const HEATMAP_LEGEND_MAX_LEVEL = 4
/** The five level indexes shown in the legend (0 to 4). */
const HEATMAP_LEGEND_LEVELS = [
	0,
	1,
	2,
	HEATMAP_LEGEND_HIGH_LEVEL,
	HEATMAP_LEGEND_MAX_LEVEL,
] as const

/** Legend layout: discrete `"swatches"` or a continuous `"gradient"` bar. */
type HeatmapLegendVariant = 'swatches' | 'gradient'

type LegendAlign = 'start' | 'center' | 'end'

const resolveLegendJustifyContent = (align: LegendAlign): string => {
	if (align === 'start') return 'flex-start'
	if (align === 'center') return 'center'
	return 'flex-end'
}

/** Props of `HeatmapLegend`. */
interface HeatmapLegendProps {
	/**
	 * Label before the swatches.
	 * @default "Less"
	 */
	readonly lessLabel?: string
	/**
	 * Label after the swatches.
	 * @default "More"
	 */
	readonly moreLabel?: string
	/**
	 * Swatch size in pixels.
	 * @default 11
	 */
	readonly cellSize?: number
	/**
	 * Gap between swatches in pixels.
	 * @default 2
	 */
	readonly gap?: number
	/**
	 * Corner radius of the swatches in pixels.
	 * @default 2
	 */
	readonly cornerRadius?: number
	/**
	 * Horizontal alignment of the legend.
	 * @default "end"
	 */
	readonly align?: 'start' | 'center' | 'end'
	/**
	 * Discrete swatches or a continuous gradient bar. The gradient uses solid colors only; patterns are ignored.
	 * @default "swatches"
	 */
	readonly variant?: HeatmapLegendVariant
	/**
	 * Width of the gradient bar in swatch units when `variant` is `"gradient"`.
	 * @default 5
	 */
	readonly gradientSpan?: number
	/**
	 * Font size in pixels of the Less and More labels.
	 * @default 12
	 */
	readonly fontSize?: number
	/** Additional class name for the Less and More labels. */
	readonly labelClass?: string
	/** Level colors and patterns. Pass the same value as the chart so swatches match the cells. */
	readonly levelStyles?: HeatmapLevelStyles
	/**
	 * Color scale used when `levelStyles` is omitted.
	 * @default the default level colors
	 */
	readonly colorScale?: (count: number | null | undefined) => string
	/**
	 * Opacity of the swatches that are not highlighted while hovering.
	 * @default 0.3
	 */
	readonly inactiveOpacity?: number
	/**
	 * Scale of the swatches that are not highlighted while hovering.
	 * @default 1
	 */
	readonly inactiveScale?: number
	/**
	 * Scale of the highlighted swatch while hovering.
	 * @default 1
	 */
	readonly activeScale?: number
	/**
	 * Syncs the swatch dimming with the chart hover.
	 * @default true inside a HeatmapInteractionProvider, false otherwise
	 */
	readonly interactive?: boolean
	/** Additional class name for the legend container. */
	readonly class?: string
}

const resolveLegendLevelStyles = (
	levelStylesProp: HeatmapLevelStyles | undefined,
	colorScale: (count: number | null | undefined) => string,
): HeatmapLevelStyles =>
	levelStylesProp ?? [
		{ color: colorScale(0), fillMode: 'solid', pattern: 'none' },
		{ color: colorScale(1), fillMode: 'solid', pattern: 'none' },
		{ color: colorScale(2), fillMode: 'solid', pattern: 'none' },
		{
			color: colorScale(HEATMAP_LEGEND_HIGH_LEVEL),
			fillMode: 'solid',
			pattern: 'none',
		},
		{
			color: colorScale(HEATMAP_LEGEND_MAX_LEVEL),
			fillMode: 'solid',
			pattern: 'none',
		},
	]

const readTooltipLevel = (
	coordinator: HeatmapHoverCoordinator | null,
): number | null => {
	const count = coordinator?.getTooltipData()?.count
	return count === undefined ? null : getHeatmapContributionLevel(count)
}

const SWATCH_SVG_STYLE = cssOf({
	display: 'block',
	height: '100%',
	width: '100%',
})
const BASE_HEATMAP_LEVEL = 0
const FULL_PATTERN_OPACITY = 1
const FIRST_LEVEL_INDEX = 0
// bklit's legend labels are 12px (the shared class would give 11px).
const LEGEND_LABEL_STYLE = cssOf({ fontSize: 12 })

interface HeatmapLegendGradientProps {
	readonly levels: readonly number[]
	readonly levelStyles: HeatmapLevelStyles
	readonly cellSize: number
	readonly gap: number
	readonly cornerRadius: number
	readonly gradientSpan: number
	readonly highlightedLevel: number | null
	readonly isDimming: boolean
	readonly inactiveOpacity: number
	readonly inactiveScale: number
	readonly activeScale: number
	readonly isInteractive: boolean
	readonly onEnter: (level: number) => void
	readonly onLeave: () => void
}

function HeatmapLegendGradient(props: HeatmapLegendGradientProps): JSX.Element {
	const barWidth = () =>
		props.gradientSpan * props.cellSize + (props.gradientSpan - 1) * props.gap
	const barHeight = () => props.cellSize
	const pillRadius = () => Math.min(props.cornerRadius, barHeight() / 2)
	const segmentWidth = () => barWidth() / props.levels.length
	const gradient = () => buildHeatmapLegendGradient(props.levelStyles)
	const barOpacity = () =>
		props.isDimming && props.highlightedLevel === null
			? props.inactiveOpacity
			: 1

	const containerStyle = createMemo(() =>
		cssOf({ height: barHeight(), width: barWidth() }),
	)
	const barStyle = createMemo(() =>
		cssOf({
			background: gradient(),
			borderRadius: pillRadius(),
			opacity: barOpacity(),
			transition: `opacity ${HEATMAP_INACTIVE_TRANSITION_CSS}`,
		}),
	)

	return (
		<div class="ts-gc-heatmap-legend-gradient" style={containerStyle()}>
			<div
				aria-hidden="true"
				class="ts-gc-heatmap-legend-gradient-bar"
				style={barStyle()}
			/>
			<For each={props.levels}>
				{(level, index) => {
					const segmentStyle = createMemo(() => {
						const isHighlighted = props.highlightedLevel === level
						const isDimmed = props.isDimming && !isHighlighted
						const hoverStyle = resolveHeatmapHoverStyle(
							isHighlighted,
							isDimmed,
							{
								activeScale: props.activeScale,
								inactiveOpacity: props.inactiveOpacity,
								inactiveScale: props.inactiveScale,
							},
						)
						return cssOf({
							cursor: props.isInteractive ? 'pointer' : undefined,
							height: barHeight(),
							left: index() * segmentWidth(),
							opacity: hoverStyle.opacity,
							transform: `scale(${hoverStyle.scale})`,
							transition: `opacity ${HEATMAP_INACTIVE_TRANSITION_CSS}, transform ${HEATMAP_INACTIVE_TRANSITION_CSS}`,
							width: segmentWidth(),
						})
					})
					return (
						<span
							class="ts-gc-heatmap-legend-gradient-segment"
							onPointerEnter={() => props.onEnter(level)}
							onPointerLeave={() => props.onLeave()}
							style={segmentStyle()}
						/>
					)
				}}
			</For>
		</div>
	)
}

interface HeatmapLegendSwatchProps {
	readonly level: number
	readonly style: HeatmapLevelStyle
	readonly cellSize: number
	readonly cornerRadius: number
}

function HeatmapLegendSwatch(props: HeatmapLegendSwatchProps): JSX.Element {
	const solidId = `ls${createUniqueId().replaceAll(/[^a-zA-Z0-9_-]/g, '')}`
	const isPattern = () =>
		isHeatmapLevelPattern(props.style) && Boolean(props.style.pattern)

	const patternShellStyle = createMemo(() =>
		cssOf({
			borderRadius: props.cornerRadius,
			height: props.cellSize,
			opacity: props.style.patternOpacity ?? FULL_PATTERN_OPACITY,
			overflow: 'hidden',
			width: props.cellSize,
		}),
	)

	const solidSwatchStyle = createMemo(() =>
		cssOf({
			backgroundColor: props.style.color,
			border:
				props.level === BASE_HEATMAP_LEVEL
					? `1px solid ${props.style.color}`
					: undefined,
			borderRadius: props.cornerRadius,
			boxSizing: 'border-box',
			height: props.cellSize,
			width: props.cellSize,
		}),
	)

	return (
		<Show
			when={isPattern()}
			fallback={
				<span
					aria-hidden="true"
					class="ts-gc-heatmap-legend-swatch"
					style={solidSwatchStyle()}
				/>
			}
		>
			{(() => {
				const patternId = () =>
					`${solidId}-${heatmapLevelPatternId(props.level)}`
				const patternNode = createMemo(() =>
					props.style.pattern
						? renderPatternPreset(
								props.style.pattern,
								`${patternId()}-base`,
								heatmapLevelPatternRenderOptions(props.style),
							)
						: undefined,
				)
				return (
					<span
						aria-hidden="true"
						class="ts-gc-heatmap-legend-swatch ts-gc-heatmap-legend-swatch--pattern"
						style={patternShellStyle()}
					>
						<svg
							aria-hidden="true"
							viewBox={`0 0 ${props.cellSize} ${props.cellSize}`}
							style={SWATCH_SVG_STYLE}
						>
							{patternNode()}
							<rect
								fill={
									patternNode() !== undefined && patternNode() !== null
										? `url(#${patternId()}-base)`
										: props.style.color
								}
								height={props.cellSize}
								rx={props.cornerRadius}
								ry={props.cornerRadius}
								width={props.cellSize}
							/>
						</svg>
					</span>
				)
			})()}
		</Show>
	)
}

/**
 * The Less to More legend: level swatches (or a gradient bar) sharing `levelStyles` with the chart.
 * Place it inside the same `HeatmapInteractionProvider` as the chart so hovering a swatch dims the other levels of the grid.
 */
function HeatmapLegend(props: HeatmapLegendProps): JSX.Element {
	const coordinator = useHeatmapCoordinatorOptional()
	const [hoveredLegendLevel, setHoveredLegendLevel] = createSignal<
		number | null
	>(coordinator?.getHoveredLegendLevel() ?? null)
	const [tooltipLevel, setTooltipLevel] = createSignal<number | null>(
		readTooltipLevel(coordinator),
	)

	onSettled(() => {
		if (!coordinator) return undefined
		const sync = (): void => {
			setHoveredLegendLevel(coordinator.getHoveredLegendLevel())
			setTooltipLevel(readTooltipLevel(coordinator))
		}
		sync()
		return coordinator.subscribe(sync)
	})

	const lessLabel = () => props.lessLabel ?? 'Less'
	const moreLabel = () => props.moreLabel ?? 'More'
	const cellSize = () => props.cellSize ?? 11
	const gap = () => props.gap ?? 2
	const cornerRadius = () => props.cornerRadius ?? 2
	const align = () => props.align ?? 'end'
	const variant = () => props.variant ?? 'swatches'
	const gradientSpan = () => props.gradientSpan ?? 5
	const inactiveOpacity = () =>
		props.inactiveOpacity ?? HEATMAP_INACTIVE_OPACITY
	const inactiveScale = () => props.inactiveScale ?? 1
	const activeScale = () => props.activeScale ?? 1
	const isInteractive = () => props.interactive ?? Boolean(coordinator)

	const levelStyles = createMemo(() =>
		resolveLegendLevelStyles(
			props.levelStyles,
			props.colorScale ?? defaultHeatmapColorScale,
		),
	)
	const hoverParams = createMemo((): HeatmapHoverStyleParams => ({
		activeScale: activeScale(),
		inactiveOpacity: inactiveOpacity(),
		inactiveScale: inactiveScale(),
	}))
	const highlightedLevel = () => hoveredLegendLevel() ?? tooltipLevel()
	const isDimming = () =>
		isInteractive() &&
		highlightedLevel() !== null &&
		isHeatmapHoverEffectEnabled(hoverParams())

	const handleLegendEnter = (level: number): void => {
		if (!isInteractive() || !coordinator) return
		coordinator.setHoveredLegendLevel(level)
	}
	const handleLegendLeave = (): void => {
		if (!isInteractive() || !coordinator) return
		coordinator.setHoveredLegendLevel(null)
	}

	const rootStyle = createMemo(() =>
		cssOf({
			fontSize: props.fontSize,
			gap: '0.375rem',
			justifyContent: resolveLegendJustifyContent(align()),
		}),
	)
	const labelClass = () =>
		props.labelClass !== undefined && props.labelClass !== ''
			? `ts-gc-heatmap-legend-label ${props.labelClass}`
			: 'ts-gc-heatmap-legend-label'
	const labelStyle = () =>
		props.fontSize === undefined ? LEGEND_LABEL_STYLE : undefined
	const swatchesStyle = createMemo(() => cssOf({ gap: gap() }))
	const look = chartLook()

	return (
		<div
			class={joinClasses(look.class, 'ts-gc-heatmap-legend', props.class)}
			style={rootStyle()}
		>
			<span class={labelClass()} style={labelStyle()}>
				{lessLabel()}
			</span>
			<Show
				when={variant() === 'gradient'}
				fallback={
					<div class="ts-gc-heatmap-legend-swatches" style={swatchesStyle()}>
						<For each={HEATMAP_LEGEND_LEVELS}>
							{(level) => {
								const swatchWrapStyle = createMemo(() => {
									const isHighlighted = highlightedLevel() === level
									const isDimmed = isDimming() && !isHighlighted
									const hoverStyle = resolveHeatmapHoverStyle(
										isHighlighted,
										isDimmed,
										hoverParams(),
									)
									return cssOf({
										cursor: isInteractive() ? 'pointer' : undefined,
										opacity: hoverStyle.opacity,
										transform: `scale(${hoverStyle.scale})`,
										transition: `opacity ${HEATMAP_INACTIVE_TRANSITION_CSS}, transform ${HEATMAP_INACTIVE_TRANSITION_CSS}`,
									})
								})
								const style = () =>
									levelStyles()[level] ?? levelStyles()[FIRST_LEVEL_INDEX]
								return (
									<span
										aria-hidden="true"
										class="ts-gc-heatmap-legend-swatch-wrap"
										onPointerEnter={() => handleLegendEnter(level)}
										onPointerLeave={handleLegendLeave}
										style={swatchWrapStyle()}
									>
										<HeatmapLegendSwatch
											cellSize={cellSize()}
											cornerRadius={cornerRadius()}
											level={level}
											style={style()}
										/>
									</span>
								)
							}}
						</For>
					</div>
				}
			>
				<HeatmapLegendGradient
					activeScale={activeScale()}
					cellSize={cellSize()}
					cornerRadius={cornerRadius()}
					gap={gap()}
					gradientSpan={gradientSpan()}
					highlightedLevel={highlightedLevel()}
					inactiveOpacity={inactiveOpacity()}
					inactiveScale={inactiveScale()}
					isDimming={isDimming()}
					isInteractive={isInteractive()}
					levels={HEATMAP_LEGEND_LEVELS}
					levelStyles={levelStyles()}
					onEnter={handleLegendEnter}
					onLeave={handleLegendLeave}
				/>
			</Show>
			<span class={labelClass()} style={labelStyle()}>
				{moreLabel()}
			</span>
		</div>
	)
}

export type { HeatmapLegendProps, HeatmapLegendVariant }
export { HEATMAP_LEGEND_LEVELS, HeatmapLegend }
