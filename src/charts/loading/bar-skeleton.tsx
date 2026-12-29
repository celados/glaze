// Ported from bklit-tanstack-charts (MIT) migrated/charts/kit/loading/bar-skeleton.tsx at 9bdabac.
import {
	createMemo,
	createSignal,
	createUniqueId,
	For,
	merge,
	Show,
} from 'solid-js'

import { createPrefersReducedMotion } from './reduced-motion'
import {
	DEFAULT_SWEEP_DURATION_S,
	SweepMask,
	hashFract,
	getSkeletonHeights,
} from './sweep-mask'

const BAR_CORNER_RADIUS = 2
const DEFAULT_BAR_COUNT = 12
const DEFAULT_FILL = 'var(--gc-foreground)'
const DEFAULT_BAR_FILL_OPACITY = 0.45
const DEFAULT_BAR_FRACTION = 0.7

const skeletonSigns = (count: number, seed: number): number[] =>
	Array.from({ length: count }, (_unused, i) =>
		hashFract((i + 1) * 78.233 + seed) < 0.5 ? -1 : 1,
	)

/** Props of `BarLoadingSkeleton`. */
interface BarLoadingSkeletonProps {
	/** Plot width in px. */
	readonly innerWidth: number
	/** Plot height in px. */
	readonly innerHeight: number
	/**
	 * Number of placeholder bars.
	 * @default 12
	 */
	readonly barCount?: number
	/**
	 * Bar fill color.
	 * @default "var(--gc-foreground)"
	 */
	readonly fill?: string
	/**
	 * Bar fill opacity.
	 * @default 0.45
	 */
	readonly fillOpacity?: number
	/**
	 * Whether bars rise from the bottom (`"bottom"`) or diverge from the vertical center (`"center"`).
	 * @default "bottom"
	 */
	readonly baseline?: 'bottom' | 'center'
	/**
	 * Bar width as a fraction of its slot, from 0 to 1.
	 * @default 0.7
	 */
	readonly barFraction?: number
	/**
	 * Length of one shimmer sweep in seconds.
	 * @default 2
	 */
	readonly durationSeconds?: number
}

/** @internal */
export function BarLoadingSkeleton(_props: BarLoadingSkeletonProps) {
	const props = merge(
		{
			barCount: DEFAULT_BAR_COUNT,
			fill: DEFAULT_FILL,
			fillOpacity: DEFAULT_BAR_FILL_OPACITY,
			baseline: 'bottom' as const,
			barFraction: DEFAULT_BAR_FRACTION,
			durationSeconds: DEFAULT_SWEEP_DURATION_S,
		},
		_props,
	)
	const reduceMotion = createPrefersReducedMotion()
	const chartId = `bar-sweep-${createUniqueId().replaceAll(/[^a-zA-Z0-9_-]/g, '')}`
	const [tick, setTick] = createSignal(0)
	const onSweepComplete = (): void => {
		setTick((prev) => prev + 1)
	}
	const heights = createMemo(() => getSkeletonHeights(props.barCount, tick()))
	const signs = createMemo(() => skeletonSigns(props.barCount, tick()))

	const barsData = createMemo(() => {
		const w = props.innerWidth
		const h = props.innerHeight
		const hs = heights()
		if (w <= 0 || h <= 0 || hs.length === 0) return []
		const bandWidth = w / hs.length
		const barW = bandWidth * props.barFraction
		const xOffset = (bandWidth * (1 - props.barFraction)) / 2
		const isCenter = props.baseline === 'center'
		const baselineY = isCenter ? h / 2 : h
		const halfBarH = isCenter ? h / 2 : h
		const sg = signs()
		return hs.map((value, i) => {
			const sign = isCenter ? (sg[i] ?? 1) : 1
			const barH = Math.max(1, halfBarH * (value / 100))
			const x = i * bandWidth + xOffset
			return {
				x,
				y: sign === 1 ? baselineY - barH : baselineY,
				width: barW,
				height: barH,
			}
		})
	})

	const renderBars = () => (
		<For each={barsData()}>
			{(bar) => (
				<rect
					fill={props.fill}
					fill-opacity={props.fillOpacity}
					height={bar.height}
					rx={BAR_CORNER_RADIUS}
					width={bar.width}
					x={bar.x}
					y={bar.y}
				/>
			)}
		</For>
	)

	return (
		<Show when={props.innerWidth > 0 && props.innerHeight > 0}>
			<Show when={!reduceMotion()} fallback={<g>{renderBars()}</g>}>
				<defs>
					<SweepMask
						chartId={chartId}
						durationSeconds={props.durationSeconds}
						height={props.innerHeight}
						onSweepComplete={onSweepComplete}
						width={props.innerWidth}
					/>
				</defs>
				<g mask={`url(#${chartId}-mask)`}>{renderBars()}</g>
			</Show>
		</Show>
	)
}
