// Ported from bklit-tanstack-charts (MIT) migrated/charts/kit/loading/sweep-mask.tsx at 9bdabac.
// Standalone bklit loading-sweep.tsx: a CSS-animated shimmer band (styles.css `gc-sweep-travel`) crosses a seeded
// skeleton silhouette through an SVG mask; it re-rolls once per pass, when the band is off-screen.
import { For } from 'solid-js'

import { cssOf } from '../style'

/** One shimmer sweep, in seconds. */
export const DEFAULT_SWEEP_DURATION_S = 2
const SWEEP_ANGLE_DEG = 25
const HEIGHT_MIN_PCT = 20
const HEIGHT_MAX_PCT = 80

// Heights come from a deterministic hash of (index, seed), never Math.random(), so server and client renders agree.
export const hashFract = (n: number): number => {
	const x = Math.sin(n) * 43_758.5453
	return x - Math.floor(x)
}

/**
 * Deterministic heights (percentages of the available height) for a seed.
 * @internal
 */
export const getSkeletonHeights = (
	count: number,
	seed = 0,
	min = HEIGHT_MIN_PCT,
	max = HEIGHT_MAX_PCT,
): number[] =>
	Array.from(
		{ length: count },
		(_unused, i) =>
			min + Math.floor(hashFract((i + 1) * 12.9898 + seed) * (max - min)),
	)

/** Bell-curve opacity stops (sin squared) for the band's soft edges. */
const BAND_STOPS = Array.from({ length: 17 }, (_unused, i) => {
	const t = i / 16
	return {
		offset: `${(t * 100).toFixed(0)}%`,
		opacity: Number((0.05 + Math.sin(t * Math.PI) ** 2 * 0.85).toFixed(3)),
	}
})

interface SweepMaskProps {
	readonly chartId: string
	readonly width: number
	readonly height: number
	readonly durationSeconds: number
	readonly onSweepComplete: () => void
}

export function SweepMask(props: SweepMaskProps) {
	const style = () =>
		cssOf({
			'--gc-sweep-w': `${props.width}px`,
			animation: `gc-sweep-travel ${props.durationSeconds}s linear infinite`,
		})
	return (
		<>
			<linearGradient id={`${props.chartId}-grad`} x1="0" x2="1" y1="0" y2="0">
				<For each={BAND_STOPS}>
					{({ offset, opacity }) => (
						<stop offset={offset} stop-color="white" stop-opacity={opacity} />
					)}
				</For>
			</linearGradient>
			<mask id={`${props.chartId}-mask`} maskUnits="userSpaceOnUse">
				{/* Oversized rect so the rotated band still covers the plot corners. */}
				<g
					transform={`rotate(${SWEEP_ANGLE_DEG} ${props.width / 2} ${props.height / 2})`}
				>
					<rect
						fill={`url(#${props.chartId}-grad)`}
						height={props.height * 3}
						onAnimationIteration={props.onSweepComplete}
						style={style()}
						width={props.width}
						x={0}
						y={-props.height}
					/>
				</g>
			</mask>
		</>
	)
}
