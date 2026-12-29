// bklit's SunburstChart (ported from bklit-tanstack-charts, MIT, migrated/charts/sunburst-chart.tsx at 9bdabac) with its `SunburstSegment`, `SunburstCenter`, `SunburstLabels`, `SunburstBreadcrumb` and `SunburstHint` children as data props.
import { createMemo } from 'solid-js'

import type { SunburstChartProps } from '../charts/sunburst'

import { SunburstShell, sunburstTable } from '../charts/sunburst'

export {
	buildArcs,
	buildSunburstBreadcrumbItems,
	clockwiseFraction,
	defaultSunburstColors,
	defaultSunburstGrowPadding,
	opacityForRelativeDepth,
	ringOptions,
	sumValues,
	sunburstCssVars,
} from '../charts/sunburst'
export type {
	ArcDatum,
	Focus,
	SunburstBreadcrumbItem,
	SunburstBreadcrumbProps,
	SunburstBreadcrumbRenderContext,
	SunburstChartProps,
	SunburstEnterTransition,
	SunburstHintContext,
	SunburstHintProps,
	SunburstLabelsProps,
	SunburstNode,
	SunburstSegmentProps,
} from '../charts/sunburst'

/**
 * Hierarchical sunburst chart: concentric rings of segments sized by value, with an enter sweep, drill-down zoom on click or Enter,
 * hover growth, a center hub to zoom out, and keyboard navigation. Configure segments, center hub, labels, hint and breadcrumb through data props.
 * It server-renders and replays its enter animation after hydration.
 */
export function SunburstChart(props: SunburstChartProps) {
	const table = createMemo(() => sunburstTable(props))
	return <SunburstShell {...props} table={table()} />
}
