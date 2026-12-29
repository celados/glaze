import type { JSX } from '@solidjs/web'
import type { ChartPoint, ChartRendererRenderContext } from '@tanstack/charts'

// Ported from bklit-tanstack-charts (MIT) migrated/charts/radar-chart.tsx at 9bdabac.
// Bklit RadarChart on TanStack Charts 1.0 native polar marks: radialLine rings, radialRule spokes,
// radialText labels, radialArea + radialDot series, mark `states` for hover emphasis, `motion()` for entrances.
// The migration read its parts from `RadarGrid` / `RadarAxis` / `RadarLabels` / `RadarArea` children and offered their geometry through `useRadar`; a Glaze chart builds the table from data props (radar/radar-table.ts).
// The component body runs once: what React recomputed per render is a memo here, and hover never rebuilds the definition (it is a host attribute and fixed CSS).
import { createEffect, createMemo, onSettled, Show, untrack } from 'solid-js'

import type { ChildTable } from '../table'
import type { RadarAreaProps } from './area'
import type { RadarAxisProps } from './axis'
import type { ResolvedArea } from './definition'
import type { RadarGridProps } from './grid'
import type { RadarLabelsProps } from './labels'
import type { RadarChartProps } from './radar-props'
import type { RadarData, RadarMetric, RadarRow } from './rows'

import {
	clearAttribute,
	raiseAttribute,
	readHoverIndex,
	writeHoverIndex,
	writeVar,
} from '../../motion/chart/host-write'
import { chartMotionRenderer, Chart } from '../../primitives/chart'
import { chart as chartLook } from '../../stylex/chart'
import { alignEntrance } from '../entrance/entrance-align'
import { erase } from '../erased-types'
import { useKeyboardFocusHold } from '../keyboard-hold'
import { createHoverSource, useHoverIndex } from '../polar/polar-hover'
import { useIsClient } from '../size/use-is-client'
import { cssOf } from '../style'
import { joinClasses, propsFor } from '../table'
import { useTapFocus } from '../touch-focus'
import { radarAreaColor } from './area'
import {
	buildDefinition,
	GRID_STAGGER_MS,
	isAreaPoint,
	LABEL_OFFSET,
	MS_BASE_DURATION,
	SERIES_BASE_MS,
	SERIES_STAGGER_MS,
} from './definition'
import {
	RADAR_ENTRANCE_CSS,
	RADAR_ENTRANCE_ORIGINS,
	radarEntranceVars,
} from './entrance'
import { MAX_SERIES, RADAR_HOVER_CSS } from './hover-css'
import { springRadarHover } from './hover-springs'

const DEFAULT_LEVELS = 5
const DEFAULT_MARGIN = 60
const DEFAULT_ENTER_MS = 1100
const MIN_SIZE = 10
const DEFAULT_VIEWBOX = 400

const radarMotion = chartMotionRenderer({
	initial: 'always',
	respectReducedMotion: true,
})
const GLOW_ATTR = 'data-gc-glow'

/** Reactive chart state passed to `RadarShell`'s `overlay` render function. */
export interface RadarChartState {
	/** The series data passed to the chart. */
	readonly data: () => readonly RadarData[]
	/** The metric axes passed to the chart. */
	readonly metrics: () => readonly RadarMetric[]
	/** Chart diameter in px (defaults to `400` when fluid). */
	readonly size: () => number
	/** Radius of the outermost grid ring in px. */
	readonly radius: () => number
	/** Number of concentric grid levels. */
	readonly levels: () => number
	/** Index of the hovered/focused series, or `null`. */
	readonly hoveredIndex: () => number | null
	/** Hovered/focused series datum, or `undefined`. */
	readonly hoveredSeries: () => RadarData | undefined
	/** Sets the hovered series index (`null` clears). */
	readonly setHoveredIndex: (index: number | null) => void
	/** Returns the resolved color of series `index`. */
	readonly getColor: (index: number) => string
	/** Returns the spoke angle in radians for `metricIndex` (first metric at 12 o'clock). */
	readonly getAngle: (metricIndex: number) => number
	/** Returns the `{ x, y }` offset from the center in px for a `0..100` value on spoke `metricIndex`. */
	readonly getPointPosition: (
		metricIndex: number,
		value: number,
	) => { readonly x: number; readonly y: number }
	/** Maps a `0..100` value to a radial distance from the center in px. */
	readonly yScale: (value: number) => number
	/** The chart's host `<div>` element once mounted. */
	readonly host: () => HTMLDivElement | undefined
}

export interface RadarShellProps extends RadarChartProps {
	/** Role -> props in paint order (radar/radar-table.ts). */
	readonly table: ChildTable
	/** Custom overlay rendered inside the chart host with live accessors for geometry and hover state.
	 * The callback runs once per mount as an owner scope. Read reactive chart accessors inside JSX or a `<Show>` condition.
	 */
	readonly overlay?: (chart: RadarChartState) => JSX.Element
}

/**
 * Radar (spider) chart shell that compares several series across the same set of metrics.
 * Hovering or keyboard-focusing a series enlarges it and dims the others. The chart is drawn on the client after mount; on the server it renders an empty shell.
 */
export function RadarShell(props: RadarShellProps) {
	let host: HTMLDivElement | undefined
	const hostRef = {
		get current() {
			return host ?? null
		},
	}
	const animate = () => props.animate ?? true
	const levels = () => props.levels ?? DEFAULT_LEVELS
	const margin = () => props.margin ?? DEFAULT_MARGIN
	const enterDurationMs = () => props.enterDurationMs ?? DEFAULT_ENTER_MS
	const staggerScale = () => props.staggerScale ?? 1
	const grid = () => propsFor<RadarGridProps>(props.table, 'radarGrid')[0]
	const axis = () => propsFor<RadarAxisProps>(props.table, 'radarAxis')[0]
	const labels = () => propsFor<RadarLabelsProps>(props.table, 'radarLabels')[0]
	const areas = () => propsFor<RadarAreaProps>(props.table, 'radarArea')

	// Hover never touches Solid state or the definition: the hovered series lives in a store mirrored onto the host as
	// `data-hover` / `--gc-radar-glow`; static CSS (radar/hover-css.ts) does the scale, emphasis, glow and dim.
	const source = createHoverSource()
	// The scene mounts after the host commits (before paint), the same gate pie/ring/funnel use: the renderer then mounts once instead of
	// being created, torn down and recreated by the dev double-mount of an initial-tree child, which replays every entrance animation.
	const mounted = useIsClient()

	const definition = createMemo(() => {
		const resolved: ResolvedArea[] = []
		for (const a of areas()) {
			if (
				Number.isInteger(a.index) &&
				a.index >= 0 &&
				a.index < props.data.length
			) {
				resolved.push({
					class: a.class,
					color: radarAreaColor(a, props.data),
					index: a.index,
					showGlow: a.showGlow ?? true,
					showPoints: a.showPoints ?? true,
					showStroke: a.showStroke ?? true,
				})
			}
		}
		if (props.metrics.length === 0) {
			return undefined
		}
		return buildDefinition({
			animate: animate(),
			areas: resolved,
			axis: axis(),
			data: props.data,
			enterDurationMs: enterDurationMs(),
			enterTransition: props.enterTransition,
			grid: grid(),
			labels: labels(),
			levels: levels(),
			margin: margin(),
			metrics: props.metrics,
			radius: Math.max(1, ((props.size ?? DEFAULT_VIEWBOX) - margin() * 2) / 2),
			staggerScale: staggerScale(),
		})
	})

	// Controlled hover: bklit's hoveredIndex drives native controlled focus; native focus reports back.
	const sceneRef: {
		current: ChartRendererRenderContext<
			RadarRow,
			string | number,
			number
		> | null
	} = { current: null }
	let lastReported: number | null = null

	useTapFocus(hostRef, () => sceneRef.current?.interaction, { mode: 'tap' })
	const onRender = (
		context: ChartRendererRenderContext<RadarRow, string | number, number>,
	): void => {
		sceneRef.current = context
	}
	const holdFocus = useKeyboardFocusHold(
		hostRef,
		() => sceneRef.current?.interaction,
	)
	const onFocusChange = (
		point: ChartPoint<RadarRow, string | number, number> | null,
	): void => {
		holdFocus(erase(point))
		const next = point && isAreaPoint(point) ? point.datum.series : null
		if (lastReported === next) {
			return
		}
		lastReported = next
		if (props.hoveredIndex === undefined) {
			source.setHovered(next)
		}
		props.onHoverChange?.(next)
	}

	// Mirror the store onto the host (imperative: no render).
	const applyHover = (): void => {
		if (!host) {
			return
		}
		const raw = source.getHovered()
		const index = raw === null || raw >= MAX_SERIES ? null : raw
		const previous = readHoverIndex(host)
		writeHoverIndex(host, index)
		springRadarHover(host, previous, index)
		if (index === null) {
			clearAttribute(host, GLOW_ATTR)
			return
		}
		// Called from pointer tasks and from the controlled-hover effect: the latest parts are read, never tracked.
		const area = untrack(() => areas().find((a) => a.index === index))
		// Host glow attribute (UPSTREAM-GAPS #31: a mark `states` glow would repaint the scene on hover).
		if (area?.showGlow ?? true) {
			raiseAttribute(host, GLOW_ATTR)
		} else {
			clearAttribute(host, GLOW_ATTR)
		}
		if (area !== undefined) {
			writeVar(
				host,
				'--gc-radar-glow',
				untrack(() => radarAreaColor(area, props.data)),
			)
		}
	}
	onSettled(() => {
		applyHover()
		return source.subscribe(applyHover)
	})

	createEffect(
		() => props.hoveredIndex,
		(controlled) => {
			if (controlled === undefined) {
				return
			}
			source.setHovered(controlled)
			if (lastReported === controlled) {
				return
			}
			lastReported = controlled
			const context = sceneRef.current
			if (!context) {
				return
			}
			const point =
				controlled === null
					? null
					: (context.scene.points.find(
							(p) => isAreaPoint(p) && p.datum.series === controlled,
						) ?? null)
			context.interaction.setControlledFocus(point, { source: 'pointer' })
		},
	)

	// Entrance pieces 1.0 text/dot motion cannot express: fixed-text CSS (radar/entrance.ts) driven by host vars.
	const entranceVars = createMemo(() => {
		const df = enterDurationMs() / MS_BASE_DURATION
		return radarEntranceVars({
			enterDurationMs: enterDurationMs(),
			enterTransition: props.enterTransition,
			labelOffset: labels()?.offset ?? LABEL_OFFSET,
			levels: levels(),
			margin: margin(),
			metricCount: props.metrics.length,
			seriesBaseMs:
				(levels() * GRID_STAGGER_MS * staggerScale() * df + SERIES_BASE_MS) *
				df,
			seriesStepMs: SERIES_STAGGER_MS * staggerScale() * df,
			size: props.size ?? DEFAULT_VIEWBOX,
			staggerScale: staggerScale(),
		})
	})

	const hasSize = () => props.size !== undefined && props.size > 0
	const hostStyle = () => ({
		...(hasSize() ? cssOf({ height: props.size, width: props.size }) : {}),
		...(animate() ? entranceVars() : {}),
		...cssOf(props.style),
	})
	const look = chartLook()
	const resolvedSize = () => props.size ?? DEFAULT_VIEWBOX
	const radius = () => Math.max(1, (resolvedSize() - margin() * 2) / 2)
	const getAngle = (metricIndex: number): number => {
		const count = Math.max(1, props.metrics.length)
		return (metricIndex / count) * 2 * Math.PI - Math.PI / 2
	}
	const yScale = (value: number): number => (value / 100) * radius()
	const getPointPosition = (
		metricIndex: number,
		value: number,
	): { readonly x: number; readonly y: number } => {
		const angle = getAngle(metricIndex)
		const r = yScale(value)
		return { x: Math.cos(angle) * r, y: Math.sin(angle) * r }
	}
	const getColor = (index: number): string => {
		const area = areas().find((a) => a.index === index)
		return radarAreaColor(area ?? { index }, props.data)
	}
	const createChartState = (): RadarChartState => {
		const hoveredIndex = useHoverIndex(source)
		return {
			data: () => props.data,
			metrics: () => props.metrics,
			size: resolvedSize,
			radius,
			levels,
			hoveredIndex,
			hoveredSeries: () => {
				const idx = hoveredIndex()
				return idx === null ? undefined : props.data[idx]
			},
			setHoveredIndex: (index) => {
				if (props.hoveredIndex === undefined) {
					source.setHovered(index)
				}
				props.onHoverChange?.(index)
			},
			getColor,
			getAngle,
			getPointPosition,
			yScale,
			host: () => host,
		}
	}
	// Changing `motionReplayKey` remounts the entrance and the chart.
	const replay = createMemo(() => ({ key: props.motionReplayKey ?? '' }), {
		equals: (a, b) => a.key === b.key,
	})

	return (
		<Show
			when={
				definition() !== undefined &&
				!(props.size !== undefined && props.size < MIN_SIZE)
			}
		>
			<div
				class={joinClasses(
					look.class,
					'bk-radar',
					hasSize() ? 'bk-radar-fixed' : 'bk-radar-fluid',
					props.class,
				)}
				data-gc-enter={animate() ? '' : undefined}
				data-gc-radar=""
				ref={(el) => {
					host = el
				}}
				style={hostStyle()}
			>
				<style>{RADAR_HOVER_CSS + RADAR_ENTRANCE_CSS}</style>
				<Show when={mounted()}>
					<Show when={replay()} keyed>
						{(_replay) => {
							// bklit's label / dot / grid-label fades are WAAPI opacity and its dot travel and label glide are JS tweens; re-stamp ours to those origins
							// (motion/chart/entrance-origin.ts). The scene mounts in the commit that follows the host's, so its CSS animations exist by frame N + 1.
							if (untrack(animate)) {
								alignEntrance(() => host, RADAR_ENTRANCE_ORIGINS)
							}
							return (
								<Chart
									ariaDescription={props.ariaDescription}
									ariaLabel={props.ariaLabel ?? 'Radar chart'}
									aspectRatio={1}
									definition={erase(definition())}
									height={props.size}
									onFocusChange={erase(onFocusChange)}
									onRender={erase(onRender)}
									renderer={radarMotion}
									width={props.size}
								/>
							)
						}}
					</Show>
				</Show>
				<Show when={props.overlay} keyed>
					{(renderOverlay) => renderOverlay(createChartState())}
				</Show>
			</div>
		</Show>
	)
}
