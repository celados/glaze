// Ported from bklit-tanstack-charts (MIT) migrated/charts/kit/pattern/pattern-lines-view.tsx at 9bdabac.
import type { PatternOrientationType } from './pattern-line-utils'

import { LinesImpl } from './pattern-lines-impl'

/** Line cap of a pattern stroke: `"square"`, `"butt"`, `"round"` or `"inherit"`. */
// Public line-pattern component; trivial wrapper preserved verbatim so the
// Pattern tree and element identity are unchanged.
type PatternLinecap = 'square' | 'butt' | 'round' | 'inherit'

/** Props of `PatternLines`. */
interface PatternLinesProps {
	/** Id of the pattern, referenced as `url(#id)` in a fill. */
	readonly id: string
	/** Width of the pattern tile in px. */
	readonly width: number
	/** Height of the pattern tile in px. */
	readonly height: number
	/** Class name added to the drawn shapes. */
	readonly class?: string
	readonly patternTransform?: string
	/** Background color of the tile. No background is drawn when omitted. */
	readonly background?: string
	/** Stroke color of the shapes. */
	readonly stroke?: string
	/** Stroke width of the shapes. */
	readonly strokeWidth?: number | string
	/** SVG dash pattern of the stroke. */
	readonly strokeDasharray?: string | number
	/**
	 * Line cap of the stroke: `"square"`, `"butt"`, `"round"` or `"inherit"`.
	 * @default "square"
	 */
	readonly strokeLinecap?: PatternLinecap
	/**
	 * SVG `shape-rendering` of the shapes.
	 * @default "auto"
	 */
	readonly shapeRendering?: string | number
	/**
	 * Directions of the lines: any of `"vertical"`, `"horizontal"`, `"diagonal"` and `"diagonalRightToLeft"`.
	 * @default ["vertical"]
	 */
	readonly orientation?: PatternOrientationType[]
}

/** A pattern tile with straight lines in one or more directions. Render it in a `<defs>` and point a fill at its `id`. */
export function PatternLines(props: PatternLinesProps) {
	return (
		<LinesImpl
			background={props.background}
			lineClass={props.class}
			height={props.height}
			id={props.id}
			orientation={props.orientation}
			patternTransform={props.patternTransform}
			shapeRendering={props.shapeRendering}
			stroke={props.stroke}
			strokeDasharray={props.strokeDasharray}
			strokeLinecap={props.strokeLinecap}
			strokeWidth={props.strokeWidth}
			width={props.width}
		/>
	)
}

export type { PatternLinecap }
