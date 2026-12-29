// Ported from bklit-tanstack-charts (MIT) migrated/charts/kit/pattern/pattern-circles.tsx at 9bdabac.
import { createMemo, For, merge, Show } from 'solid-js'

import { Pattern } from './pattern'
import {
	DEFAULT_CIRCLE_RADIUS,
	HALF_DIVISOR,
	TILE_ORIGIN,
} from './pattern-geometry'
import { cx } from './pattern-line-utils'

/** Props of `PatternCircles`. */
// Circle-tile pattern (visx port); corner complements mirror bklit's tile.
interface PatternCirclesProps {
	/** Id of the pattern, referenced as `url(#id)` in a fill. */
	readonly id: string
	/** Width of the pattern tile in px. */
	readonly width: number
	/** Height of the pattern tile in px. */
	readonly height: number
	/**
	 * Radius of the circle in px.
	 * @default 2
	 */
	readonly radius?: number
	/** Fill color of the circle. */
	readonly fill?: string
	/** Class name added to the drawn shapes. */
	readonly class?: string
	/** Stroke color of the circle. */
	readonly stroke?: string
	/** Stroke width of the circle. */
	readonly strokeWidth?: number | string
	/** SVG dash pattern of the stroke. */
	readonly strokeDasharray?: number | string
	/**
	 * Also draw circles at the four tile corners.
	 * @default false
	 */
	readonly complement?: boolean
	/** Background color of the tile. No background is drawn when omitted. */
	readonly background?: string
	readonly patternTransform?: string
}

/** A pattern tile with one circle. Render it in a `<defs>` and point a fill at its `id`, for example `fill="url(#my-dots)"`. */
export function CirclesImpl(_props: PatternCirclesProps) {
	const props = merge(
		{ radius: DEFAULT_CIRCLE_RADIUS, complement: false },
		_props,
	)
	const corners = createMemo<readonly (readonly [number, number])[]>(() =>
		props.complement
			? [
					[TILE_ORIGIN, TILE_ORIGIN],
					[TILE_ORIGIN, props.height],
					[props.width, TILE_ORIGIN],
					[props.width, props.height],
				]
			: [],
	)
	return (
		<Pattern
			id={props.id}
			width={props.width}
			height={props.height}
			patternTransform={props.patternTransform}
		>
			<Show when={props.background}>
				<rect
					width={props.width}
					height={props.height}
					fill={props.background}
				/>
			</Show>
			<circle
				class={cx('visx-pattern-circle', props.class)}
				cx={props.width / HALF_DIVISOR}
				cy={props.height / HALF_DIVISOR}
				r={props.radius}
				fill={props.fill}
				stroke={props.stroke}
				stroke-width={props.strokeWidth}
				stroke-dasharray={props.strokeDasharray?.toString()}
			/>
			<For each={corners()}>
				{([cornerX, cornerY]) => (
					<circle
						class={cx(
							'visx-pattern-circle visx-pattern-circle-complement',
							props.class,
						)}
						cx={cornerX}
						cy={cornerY}
						r={props.radius}
						fill={props.fill}
						stroke={props.stroke}
						stroke-width={props.strokeWidth}
						stroke-dasharray={props.strokeDasharray?.toString()}
					/>
				)}
			</For>
		</Pattern>
	)
}
