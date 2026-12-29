// Ported from bklit-tanstack-charts (MIT) migrated/charts/funnel-chart.tsx at 9bdabac.
// Bklit FunnelChart on TanStack Charts: one custom mark lays the stages out from the final plot bounds (concentric ring areas, gradient fill),
// hover dim, pop-out and entrance are static CSS (chart.css), and hover/keyboard focus is a cell-containment focus strategy.
import type { JSX } from '@solidjs/web'
import type {
	ChartInteractionController,
	ChartPoint,
	ChartRendererRenderContext,
} from '@tanstack/charts'

import { isServer } from '@solidjs/web'
import { motion } from '@tanstack/charts/motion'
import { scaleLinear } from '@tanstack/charts/scales/linear'
import { defineChart } from '@tanstack/charts/scene'
import {
	createEffect,
	createMemo,
	createSignal,
	createUniqueId,
	For,
	isHydrating,
	onSettled,
	Show,
	untrack,
} from 'solid-js'

import type { EntranceOrigin } from '../../motion/chart/entrance-origin'
import type { RenderStart } from '../entrance/entrance-align'
import type { FunnelDatum } from './focus'
import type { FunnelChartProps, FunnelStage } from './funnel-props'
import type { FunnelMarkConfig } from './marks'
import type { FunnelPop } from './pop-spring'

import { writeHoverIndex } from '../../motion/chart/host-write'
import { Chart } from '../../primitives/chart'
import { chart as chartLook } from '../../stylex/chart'
import { createOverlayStore, useOverlayStore } from '../cartesian/focus-layer'
import { alignEntrance } from '../entrance/entrance-align'
import { erase } from '../erased-types'
import { intFmt } from '../format'
import { useKeyboardFocusHold } from '../keyboard-hold'
import { ResourceHost } from '../resource-host'
import { cssOf } from '../style'
import { joinClasses } from '../table'
import { useTapFocus } from '../touch-focus'
import { createFunnelFocus, FUNNEL_FOCUS_LAYER } from './focus'
import { funnelEntranceVars, funnelHoverVars, MAX_STAGES } from './host-vars'
import {
	buildFunnelGradients,
	createFunnelMark,
	popExtra,
	stageColor,
} from './marks'
import { createFunnelPop } from './pop-spring'

const FUNNEL_ENTRANCE_ORIGINS = {
	'gc-funnel-grow': 'motion',
	'gc-funnel-label-in': 'frame',
} as const satisfies Readonly<Record<string, EntranceOrigin>>

// `initial: "always"` replays the entrance on mount; updates (hover pop-out) use the marks' own spring motion.
const RENDERER = motion({
	initial: 'always',
	respectReducedMotion: true,
	transition: { duration: 200, easing: 'ease-out', type: 'tween' },
})
const ASPECT_HORIZONTAL = 2.2
const ASPECT_VERTICAL = 1 / 1.8
const fmtPct = (pct: number): string => `${Math.round(pct)}%`
const CHART_STYLE = cssOf({ overflow: 'visible', width: '100%' })
const HOST_BASE_STYLE = cssOf({
	position: 'relative',
	userSelect: 'none',
	width: '100%',
})

type ResolvedGrid = NonNullable<FunnelMarkConfig['grid']>

const resolveGrid = (grid: FunnelChartProps['grid']): ResolvedGrid | null => {
	if (grid === false || grid === undefined) return null
	const options = grid === true ? {} : grid
	const lines = options.lines ?? true
	const bands = options.bands ?? true
	return {
		bandColor: options.bandColor ?? 'var(--gc-muted)',
		bands,
		lineColor: options.lineColor ?? 'var(--chart-grid)',
		lineOpacity: options.lineOpacity ?? 1,
		lines,
		lineWidth: options.lineWidth ?? 1,
	}
}

/** Reactive chart state passed to `FunnelShell`'s `overlay` render function. */
export interface FunnelChartState {
	/** Ordered funnel stages currently plotted. */
	readonly data: () => readonly FunnelStage[]
	/** Funnel layout orientation (`"horizontal"` or `"vertical"`). */
	readonly orientation: () => 'horizontal' | 'vertical'
	/** Index of the hovered/focused stage, or `null`. */
	readonly hoveredIndex: () => number | null
	/** Hovered/focused stage datum, or `undefined`. */
	readonly hoveredStage: () => FunnelStage | undefined
	/** Sets the hovered stage index (`null` clears). */
	readonly setHoveredIndex: (index: number | null) => void
	/** The chart's host `<div>` element once mounted. */
	readonly host: () => HTMLDivElement | undefined
}

/** Props of the `FunnelShell` kit shell (adds `overlay`). */
export interface FunnelShellProps extends FunnelChartProps {
	/** Custom overlay rendered inside the funnel host with live accessors for stage data and hover state.
	 * The callback runs once per mount as an owner scope. Read reactive chart accessors inside JSX or a `<Show>` condition.
	 */
	readonly overlay?: (chart: FunnelChartState) => JSX.Element
}

function FunnelBody(props: FunnelShellProps) {
	let host: HTMLDivElement | undefined
	const hostRef = {
		get current() {
			return host ?? null
		},
	}
	const renderStart: RenderStart = { current: null }
	const idPrefix = `f${createUniqueId().replaceAll(/[^a-zA-Z0-9_-]/g, '')}`
	// Pattern defs live in a hidden resource host (url(#id) resolves document-wide). The definition keys on whether a pattern exists, never on the
	// render function's identity, so an inline renderPattern cannot rebuild it.
	const patternPrefix = `${idPrefix}-fp`
	const hasPattern = () => props.renderPattern !== undefined
	const horizontal = () => (props.orientation ?? 'horizontal') === 'horizontal'
	const color = () => props.color ?? 'var(--chart-1)'
	const layers = () => Math.max(1, props.layers ?? 3)
	const gap = () => props.gap ?? 4
	const staggerDelay = () => props.staggerDelay ?? 0.12
	const gridConfig = createMemo(() => resolveGrid(props.grid))
	const aspect = () => (horizontal() ? ASPECT_HORIZONTAL : ASPECT_VERTICAL)

	// Only a renderPattern needs the width (tile origins per stage); it arrives with the first render.
	const [patternWidth, setPatternWidth] = createSignal(0)

	// Ring pop springs (pop-spring.ts): velocity-preserving retarget on a hover change; the resting pop is static CSS.
	const popRef: { current: FunnelPop | null } = { current: null }
	const popDeps = createMemo(
		() => ({ horizontal: horizontal(), layers: layers() }),
		{
			equals: (a, b) => a.horizontal === b.horizontal && a.layers === b.layers,
		},
	)
	createEffect(
		() => popDeps(),
		({ horizontal: h, layers: l }) => {
			if (!host) return undefined
			const pop = createFunnelPop(host, {
				horizontal: h,
				layers: l,
				popOf: popExtra,
			})
			popRef.current = pop
			return () => {
				pop.dispose()
				popRef.current = null
			}
		},
	)

	// A stage's rings remount at its bklit enterComplete, stage * staggerDelay + duration (funnel-chart.tsx:241-244,268-269 vs :319-320, use-enter-complete.ts:12-27, use-mount-progress.ts:21-24):
	// a hovered stage springs up from rest again then.
	onSettled(() => {
		const { count, durationSec, stagger } = untrack(() => ({
			count: Math.min(props.data.length, MAX_STAGES),
			durationSec: props.enterTransition?.duration ?? 1.1,
			stagger: staggerDelay(),
		}))
		const timers: number[] = []
		for (let stage = 0; stage < count; stage += 1) {
			// Per-stage enterComplete at stage * staggerDelay + duration: use-enter-complete.ts:12-27, funnel-chart.tsx:244,268 (UPSTREAM-GAPS #38).
			timers.push(
				window.setTimeout(
					() => {
						popRef.current?.restart(stage)
					},
					(stage * stagger + durationSec) * 1000,
				),
			)
		}
		return () => {
			for (const timer of timers) {
				window.clearTimeout(timer)
			}
		}
	})

	// Hover never touches reactive state or the definition: the focused stage is written to the host as `data-hover` and the
	// static rules in chart.css do the dim, pop-out and label dim.
	const hoveredStore = createOverlayStore<number | null>(null)
	const applyHover = (stage: number | null): void => {
		hoveredStore.set(stage)
		if (!host) return
		// Beyond the rule cap a stage has no emphasis rules: leave the host un-hovered rather than dimming everything.
		const capped = stage === null || stage >= MAX_STAGES ? null : stage
		writeHoverIndex(host, capped)
		popRef.current?.to(capped)
	}

	// bklit paints each stage in its own svg, so a pattern's tile origin is the stage's top-left; here every stage shares the plot's
	// origin, so each stage's pattern is shifted by its stage offset when the resources are rendered.
	const stagePx = () =>
		((horizontal() ? patternWidth() : patternWidth() / aspect()) + gap()) /
		Math.max(1, props.data.length)

	// Accepted divergence (SSR only): the hydrating render repeats the server's fallback label measurements so the markup matches;
	// the next render measures with canvas, so pills and label baselines can shift by up to ~7px after hydration. Client-only mounts measure from the first frame.
	const [hydrating, setHydrating] = createSignal(isServer || isHydrating())
	onSettled(() => {
		setHydrating(false)
	})

	const definition = createMemo(() => {
		const h = horizontal()
		const data = props.data
		const stageAxis = scaleLinear().domain(
			h ? [0, data.length] : [data.length, 0],
		)
		const crossAxis = scaleLinear().domain([-0.5, 0.5])
		return defineChart({
			focus: createFunnelFocus(h),
			focusRing: false,
			gradients: buildFunnelGradients(data, h),
			guides: false,
			margin: { bottom: 0, left: 0, right: 0, top: 0 },
			marks: [
				createFunnelMark({
					color: color(),
					curved: (props.edges ?? 'curved') === 'curved',
					formatPercentage: props.formatPercentage ?? fmtPct,
					formatValue: props.formatValue ?? intFmt,
					gapPx: gap(),
					grid: gridConfig(),
					horizontal: h,
					labelAlign: props.labelAlign ?? 'center',
					labelLayout: props.labelLayout ?? 'spread',
					labelOrientation: props.labelOrientation,
					layers: layers(),
					measureText: !hydrating(),
					patternPrefix: hasPattern() ? patternPrefix : undefined,
					showLabels: props.showLabels ?? true,
					showPercentage: props.showPercentage ?? true,
					showValues: props.showValues ?? true,
					stages: data,
				}),
			],
			scales: h
				? { x: { scale: stageAxis }, y: { scale: crossAxis } }
				: { x: { scale: crossAxis }, y: { scale: stageAxis } },
		})
	})

	// Controlled hover: drive the same native focus the pointer would.
	const interactionRef: {
		current: ChartInteractionController<FunnelDatum, number, number> | null
	} = { current: null }
	const sceneRef: {
		current:
			| ChartRendererRenderContext<FunnelDatum, number, number>['scene']
			| null
	} = { current: null }
	useTapFocus(hostRef, () => erase(interactionRef.current), { mode: 'tap' })

	const applyControlledHover = (): void => {
		const interaction = interactionRef.current
		const target = untrack(() => props.hoveredIndex)
		if (!interaction || target === undefined) return
		if (target === null) {
			interaction.setControlledFocus(null)
			return
		}
		const point = sceneRef.current?.points.find(
			(candidate) =>
				candidate.datum.stage === target &&
				candidate.datum.layer === FUNNEL_FOCUS_LAYER,
		)
		if (point) interaction.setControlledFocus(point)
	}

	createEffect(
		() => props.hoveredIndex,
		(target) => {
			if (target !== undefined) applyHover(target)
			applyControlledHover()
		},
	)

	const handleRender = (
		context: ChartRendererRenderContext<FunnelDatum, number, number>,
	): void => {
		interactionRef.current = context.interaction
		sceneRef.current = context.scene
		if (untrack(hasPattern)) setPatternWidth(context.scene.width)
		applyControlledHover()
	}

	let lastStage: number | null = null
	const holdFocus = useKeyboardFocusHold(hostRef, () =>
		erase(interactionRef.current),
	)
	const handleFocusChange = (
		point: ChartPoint<FunnelDatum, number, number> | null,
	): void => {
		holdFocus(erase(point))
		// A rebuild with new datum objects re-reports the same stage (core dedupes only on identity + Object.is datum); one commit per stage.
		const stage = point ? point.datum.stage : null
		if (stage === lastStage) return
		lastStage = stage
		applyHover(stage)
		untrack(() => props.onHoverChange)?.(stage)
	}

	const hoverVars = createMemo(() =>
		funnelHoverVars(layers(), horizontal(), popExtra),
	)
	const entranceVars = createMemo(() =>
		funnelEntranceVars({
			durationSec: props.enterTransition?.duration ?? 1.1,
			ease: Array.isArray(props.enterTransition?.ease)
				? props.enterTransition.ease
				: undefined,
			horizontal: horizontal(),
			staggerDelaySec: staggerDelay(),
		}),
	)
	const hostStyle = createMemo(() => ({
		...HOST_BASE_STYLE,
		...hoverVars(),
		...entranceVars(),
		...cssOf(props.style),
	}))

	const look = chartLook()
	const createChartState = (): FunnelChartState => {
		const hoveredIndex = useOverlayStore(hoveredStore)
		return {
			data: () => props.data,
			orientation: () => props.orientation ?? 'horizontal',
			hoveredIndex,
			hoveredStage: () => {
				const idx = hoveredIndex()
				return idx === null ? undefined : props.data[idx]
			},
			setHoveredIndex: (index) => {
				if (props.hoveredIndex === undefined) {
					applyHover(index)
				}
				props.onHoverChange?.(index)
			},
			host: () => host,
		}
	}
	// Entrance starts on the first draw, without bklit's measure-effect re-render (funnel-chart.tsx:798-803), at the user's direction (no frame waits); the curve is unchanged.
	alignEntrance(() => host, FUNNEL_ENTRANCE_ORIGINS, renderStart)

	return (
		<div
			class={joinClasses(look.class, props.class)}
			data-gc-chart="funnel"
			data-gc-hydrating={hydrating() ? '' : undefined}
			data-slot="chart"
			ref={(el) => {
				host = el
			}}
			style={hostStyle()}
		>
			<Chart
				ariaDescription={props.ariaDescription}
				ariaLabel={props.ariaLabel ?? 'Funnel chart'}
				aspectRatio={aspect()}
				definition={definition()}
				idPrefix={idPrefix}
				onFocusChange={handleFocusChange}
				onRender={handleRender}
				renderer={RENDERER}
				style={CHART_STYLE}
			/>
			<Show when={props.renderPattern}>
				{(renderPattern) => (
					<ResourceHost
						idPrefix={patternPrefix}
						resources={
							<For each={props.data}>
								{(stage, index) => {
									const baseId = () => `${patternPrefix}-${index()}-base`
									const scopedId = () => `${patternPrefix}-${index()}`
									const offset = () => index() * stagePx()
									const dx = () => (horizontal() ? offset() : 0)
									const dy = () => (horizontal() ? 0 : offset())
									return (
										<>
											{renderPattern()(baseId(), stageColor(stage, color()))}
											<pattern
												id={scopedId()}
												href={`#${baseId()}`}
												patternTransform={`translate(${dx()} ${dy()})`}
											/>
										</>
									)
								}}
							</For>
						}
					/>
				)}
			</Show>
			<Show when={props.overlay} keyed>
				{(renderOverlay) => renderOverlay(createChartState())}
			</Show>
		</div>
	)
}

/**
 * Funnel chart shell: shows how a value narrows across ordered stages, such as a sales pipeline.
 * Each stage is drawn as a segment with halo rings, sized relative to the first stage, with its value, percentage and name.
 */
export function FunnelShell(props: FunnelShellProps) {
	return (
		<Show when={props.data.length > 0}>
			<FunnelBody {...props} />
		</Show>
	)
}
