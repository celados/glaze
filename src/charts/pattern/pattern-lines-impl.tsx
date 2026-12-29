// Ported from bklit-tanstack-charts (MIT) migrated/charts/kit/pattern/pattern-lines-impl.tsx at 9bdabac.
import { For, merge, Show } from 'solid-js'

import type { PatternOrientationType } from './pattern-line-utils'
import type { PatternLinecap } from './pattern-lines-view'

import { Pattern } from './pattern'
import {
	cx,
	pathForOrientation,
	VERTICAL_ORIENTATION,
} from './pattern-line-utils'

interface LinesImplProps {
	readonly id: string
	readonly width: number
	readonly height: number
	readonly lineClass?: string
	readonly background?: string
	readonly stroke?: string
	readonly strokeWidth?: number | string
	readonly strokeDasharray?: string | number
	readonly strokeLinecap?: PatternLinecap
	readonly shapeRendering?: string | number
	readonly orientation?: readonly PatternOrientationType[]
	readonly patternTransform?: string
}

export function LinesImpl(_props: LinesImplProps) {
	const props = merge(
		{
			strokeLinecap: 'square',
			shapeRendering: 'auto',
			orientation: VERTICAL_ORIENTATION,
		},
		_props,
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
					class={cx('visx-pattern-line-background')}
					width={props.width}
					height={props.height}
					fill={props.background}
				/>
			</Show>
			<For each={props.orientation}>
				{(orientation) => (
					<path
						class={cx('visx-pattern-line', props.lineClass)}
						d={pathForOrientation({ height: props.height, orientation })}
						stroke={props.stroke}
						stroke-width={props.strokeWidth}
						stroke-dasharray={props.strokeDasharray?.toString()}
						stroke-linecap={props.strokeLinecap as 'square'}
						shape-rendering={props.shapeRendering as 'auto'}
					/>
				)}
			</For>
		</Pattern>
	)
}
