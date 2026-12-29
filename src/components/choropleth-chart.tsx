// bklit's ChoroplethChart (ported from bklit-tanstack-charts, MIT, migrated/charts/choropleth-chart.tsx at 9bdabac) with its `ChoroplethFeatureComponent`, `ChoroplethGraticule` and `ChoroplethTooltip` children as data props.
import { createMemo } from 'solid-js'

import type { ChoroplethChartProps } from '../charts/choropleth'

import { ChoroplethShell, choroplethTable } from '../charts/choropleth'

export { identityMatrix } from '../charts/choropleth'
export type {
	ChoroplethChartProps,
	ChoroplethFeature,
	ChoroplethFeatureProperties,
	ChoroplethFeatureProps,
	ChoroplethGraticuleProps,
	ChoroplethMargin,
	ChoroplethTooltipData,
	ChoroplethTooltipProps,
	TransformMatrix,
} from '../charts/choropleth'

/**
 * Map of regions filled by data, drawn from GeoJSON features with a Mercator projection.
 * Configure feature shading, optional graticule lines and the hover tooltip through `feature`, `graticule` and `tooltip` data props.
 * It server-renders and replays its enter animation after hydration.
 */
export function ChoroplethChart(props: ChoroplethChartProps) {
	const table = createMemo(() => choroplethTable(props))
	return <ChoroplethShell {...props} table={table()} />
}
