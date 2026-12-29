// Ported from bklit-tanstack-charts (MIT) migrated/charts/kit/loading/line-sweep.tsx at 9bdabac.
import type { CurveFactory } from 'd3-shape'

import { area as d3Area, line as d3Line } from 'd3-shape'
import {
	createEffect,
	createMemo,
	createSignal,
	createUniqueId,
	merge,
	Show,
} from 'solid-js'

import { createPrefersReducedMotion } from './reduced-motion'
import {
	DEFAULT_SWEEP_DURATION_S,
	SweepMask,
	getSkeletonHeights,
} from './sweep-mask'

const DEFAULT_POINT_COUNT = 14
const LINE_STROKE_OPACITY = 0.55
const AREA_FILL_TOP_OPACITY = 0.18
const AREA_FILL_BOTTOM_OPACITY = 0.02
/** bklit line-loading-timing.ts LOADING_LABEL_EXIT_S / LINE_LOADING_PULSE_EASE. */
const transitionAnimation = (mode: 'exit' | 'enter'): string =>
	`gc-sweep-fade-${mode} 0.45s cubic-bezier(0.85, 0, 0.15, 1) forwards`
const TRANSITION_STYLES = {
	exit: { animation: transitionAnimation('exit') },
	enter: { animation: transitionAnimation('enter') },
} as const

/** Props of `LineLoadingSweep`. */
interface LineLoadingSweepProps {
	/** d3 curve factory for the silhouette, so it matches the chart's interpolation. */
	curve: CurveFactory
	/**
	 * Also fill the silhouette as an area.
	 * @default false
	 */
	withArea?: boolean
	/**
	 * `"loop"` repeats, `"exit"` fades out as loading finishes, `"enter"` fades in when the chart returns to loading.
	 * @default "loop"
	 */
	mode?: 'loop' | 'exit' | 'enter'
	/** Called when an `"exit"` or `"enter"` transition finishes. */
	onTransitionComplete?: () => void
	/**
	 * Line color.
	 * @default "var(--chart-foreground)"
	 */
	stroke?: string
	/**
	 * Line opacity.
	 * @default 0.55
	 */
	strokeOpacity?: number
	/**
	 * Line width in px.
	 * @default 2
	 */
	strokeWidth?: number
	/**
	 * Number of points in the silhouette.
	 * @default 14
	 */
	pointCount?: number
	/**
	 * Length of one shimmer sweep in seconds.
	 * @default 2
	 */
	durationSeconds?: number
	/** Plot width in px. */
	innerWidth: number
	/** Plot height in px. */
	innerHeight: number
}

/** @internal */
export function LineLoadingSweep(_props: LineLoadingSweepProps) {
	const props = merge(
		{
			withArea: false,
			mode: 'loop',
			stroke: 'var(--chart-foreground)',
			strokeOpacity: LINE_STROKE_OPACITY,
			strokeWidth: 2,
			pointCount: DEFAULT_POINT_COUNT,
			durationSeconds: DEFAULT_SWEEP_DURATION_S,
		},
		_props,
	)
	const reduceMotion = createPrefersReducedMotion()
	const chartId = `line-sweep-${createUniqueId().replaceAll(/[^a-zA-Z0-9_-]/g, '')}`
	const isLoop = () => props.mode === 'loop'
	const [tick, setTick] = createSignal(0)
	// Re-roll only while looping; a transition holds the silhouette so it fades as one piece.
	const onSweepComplete = (): void => {
		if (isLoop()) {
			setTick((prev) => prev + 1)
		}
	}
	const heights = createMemo(() => getSkeletonHeights(props.pointCount, tick()))
	const pathD = createMemo(() => {
		const h = heights()
		const width = props.innerWidth
		const height = props.innerHeight
		if (width <= 0 || height <= 0 || h.length < 2) {
			return null
		}
		const x = (index: number): number => (index / (h.length - 1)) * width
		const y = (value: number): number => height - (value / 100) * height
		const points = h.map((value, index) => ({ index, value }))
		return {
			line:
				d3Line<{ index: number; value: number }>()
					.curve(props.curve)
					.x((d) => x(d.index))
					.y((d) => y(d.value))(points) ?? '',
			area:
				d3Area<{ index: number; value: number }>()
					.curve(props.curve)
					.x((d) => x(d.index))
					.y0(height)
					.y1((d) => y(d.value))(points) ?? '',
		}
	})
	// Reduced motion has no fade to wait for: hand off at once or the phase machine would stall mid-transition.
	createEffect(
		() => reduceMotion() && !isLoop(),
		(handOff) => {
			if (handOff) {
				props.onTransitionComplete?.()
			}
		},
	)
	const areaGradient = () => (
		<Show when={props.withArea}>
			<linearGradient id={`${chartId}-area`} x1="0" x2="0" y1="0" y2="1">
				<stop
					offset="0%"
					stop-color={props.stroke}
					stop-opacity={AREA_FILL_TOP_OPACITY}
				/>
				<stop
					offset="100%"
					stop-color={props.stroke}
					stop-opacity={AREA_FILL_BOTTOM_OPACITY}
				/>
			</linearGradient>
		</Show>
	)
	const silhouette = (d: { readonly line: string; readonly area: string }) => (
		<>
			<Show when={props.withArea}>
				<path d={d.area} fill={`url(#${chartId}-area)`} />
			</Show>
			<path
				d={d.line}
				fill="none"
				stroke={props.stroke}
				stroke-linecap="round"
				stroke-opacity={props.strokeOpacity}
				stroke-width={props.strokeWidth}
			/>
		</>
	)
	const transitionStyle = () =>
		isLoop() ? undefined : TRANSITION_STYLES[props.mode as 'exit' | 'enter']
	// A handler binds once: the mode is read when the animation ends.
	const onTransitionEnd = (): void => {
		if (!isLoop()) {
			props.onTransitionComplete?.()
		}
	}
	return (
		<Show when={pathD()}>
			{(d) => (
				<Show
					when={!reduceMotion()}
					fallback={
						<>
							<Show when={props.withArea}>
								<defs>{areaGradient()}</defs>
							</Show>
							{silhouette(d())}
						</>
					}
				>
					<defs>
						{areaGradient()}
						<SweepMask
							chartId={chartId}
							durationSeconds={props.durationSeconds}
							height={props.innerHeight}
							onSweepComplete={onSweepComplete}
							width={props.innerWidth}
						/>
					</defs>
					<g
						mask={`url(#${chartId}-mask)`}
						onAnimationEnd={onTransitionEnd}
						style={transitionStyle()}
					>
						{silhouette(d())}
					</g>
				</Show>
			)}
		</Show>
	)
}
