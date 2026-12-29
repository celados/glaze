// Ported from bklit-tanstack-charts (MIT) migrated/charts/kit/pattern/pattern.tsx at 9bdabac.
import type { JSX } from '@solidjs/web'

// Base Pattern renders the bare <pattern> element; the resource host owns the one <defs>.
interface PatternProps {
	readonly id: string
	readonly width: number
	readonly height: number
	/** Moves the tile origin (the reference-area host shifts tiles to the plot origin). */
	readonly patternTransform?: string
	readonly children: JSX.Element
}

export function Pattern(props: PatternProps) {
	return (
		<pattern
			id={props.id}
			width={props.width}
			height={props.height}
			patternUnits="userSpaceOnUse"
			patternTransform={props.patternTransform}
		>
			{props.children}
		</pattern>
	)
}
