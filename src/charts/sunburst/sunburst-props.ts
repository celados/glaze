// The props of SunburstChart: the migration's SunburstChartProps with its `SunburstSegment`, `SunburstCenter`, `SunburstLabels`, `SunburstBreadcrumb` and `SunburstHint` carrier children replaced by data props.
import type { EnterTransition } from '../../motion/chart/phase'
import type { StyleInput } from '../style'
import type { SunburstNode } from './arcs'
import type { SunburstBreadcrumbProps } from './breadcrumb'
import type { SunburstLabelsProps, SunburstSegmentProps } from './carriers'
import type { SunburstHintProps } from './hint'

/** Enter animation override for `SunburstChart`: `duration` is the length of the enter sweep in seconds (default 1.1). */
export type SunburstEnterTransition = Pick<EnterTransition, 'duration'>

/** Props of `SunburstChart`. */
export interface SunburstChartProps {
	/** Hierarchical data tree. Parent values are summed from their children. */
	readonly data: SunburstNode
	/**
	 * Chart diameter in pixels. The chart shrinks to fit narrower containers.
	 * @default 520
	 */
	readonly size?: number
	/**
	 * Change this number to replay the enter animation.
	 * @default 0
	 */
	readonly playKey?: number
	/** Additional class name for the chart wrapper. */
	readonly class?: string
	/** Inline styles for the chart wrapper, merged over the defaults. */
	readonly style?: StyleInput
	/** Controlled drill-down focus: the id of the focused node (names from the root joined with `" / "`). Omit for uncontrolled drill-down. */
	readonly focusId?: string
	/** Called with the new node id when the focus changes through a segment click, the center hub, a keyboard zoom or a breadcrumb. */
	readonly onFocusChange?: (focusId: string) => void
	/** Controlled hover: the index of the hovered arc in the `arcs` array returned by `buildArcs`, or `null` for none. */
	readonly hoveredIndex?: number | null
	/** Called with the arc index (or `null`) when the hovered arc changes. */
	readonly onHoverChange?: (index: number | null) => void
	/**
	 * How far in pixels the hovered segment grows outward.
	 * @default 8
	 */
	readonly hoverPop?: number
	/**
	 * Inset in pixels reserved inside the chart for hover growth, relative to `size`.
	 * @default derived from the tree depth, `size` and `hoverPop`
	 */
	readonly padding?: number
	/**
	 * Overrides the enter animation. Only `duration` (in seconds) is used.
	 * @default { duration: 1.1 }
	 */
	readonly enterTransition?: SunburstEnterTransition
	/**
	 * Scales the stagger between rings and segments during the enter animation.
	 * @default 1
	 */
	readonly enterStaggerScale?: number
	/** Per-segment color, fill or opacity overrides, addressed by `arcIndex` from `buildArcs`. */
	readonly segments?: readonly SunburstSegmentProps[]
	/** Enables the center hub: after zooming in, click it (or press Enter on it) to zoom back out. */
	readonly center?: boolean
	/** Shows segment names at segment centers, fading in once the enter sweep has played. `true` uses the defaults. */
	readonly labels?: SunburstLabelsProps | boolean
	/** Hint text below the chart showing the hovered path or zoom instructions. `true` uses the defaults. */
	readonly hint?: SunburstHintProps | boolean
	/** Optional drill-down breadcrumb slot above the chart. */
	readonly breadcrumb?: SunburstBreadcrumbProps
	/** Accessible label of the chart. Defaults to `"Sunburst chart of <data.name>"`. */
	readonly ariaLabel?: string
	/** Longer accessible description of the chart. */
	readonly ariaDescription?: string
}
