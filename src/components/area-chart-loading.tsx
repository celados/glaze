// bklit's AreaChartLoading (ported from bklit-tanstack-charts, MIT, migrated/charts/area-chart-loading.tsx at 9bdabac): an AreaChart with status="loading" over generated skeleton rows.
import { curveNatural } from 'd3-shape'
import { merge } from 'solid-js'

import type { CartesianLoadingProps } from '../charts/cartesian'
import type { LoadingStyle } from '../charts/kit'

import {
	DEFAULT_LOADING_GRID_SHIMMER_STROKE,
	DEFAULT_LOADING_GRID_STROKE,
	DEFAULT_LOADING_STROKE,
	DEFAULT_LOADING_STROKE_OPACITY,
} from '../charts/cartesian'
import { generateChartSkeletonData } from '../charts/kit'
import { AreaChart } from './area-chart'

export type AreaChartLoadingProps = CartesianLoadingProps

const LOADING_DATA_KEY = 'value'

/** Ready-made loading placeholder for an area chart: a skeleton area that pulses over a shimmering grid. Use it while data is fetching instead of building a `status="loading"` chart yourself. */
export function AreaChartLoading(_props: AreaChartLoadingProps) {
	const props = merge(
		{
			stroke: DEFAULT_LOADING_STROKE,
			strokeOpacity: DEFAULT_LOADING_STROKE_OPACITY,
			gridStroke: DEFAULT_LOADING_GRID_STROKE,
			gridShimmerStroke: DEFAULT_LOADING_GRID_SHIMMER_STROKE,
			gridShimmer: true,
			loadingStyle: 'pulse' as LoadingStyle,
			label: 'Loading',
			aspectRatio: '2 / 1',
		},
		_props,
	)
	const data = generateChartSkeletonData({ dataKey: LOADING_DATA_KEY })
	return (
		<AreaChart
			animationDuration={0}
			aspectRatio={props.aspectRatio}
			class={props.class}
			data={data}
			loadingLabel={props.label}
			margin={props.margin}
			status="loading"
			grid={{
				horizontal: true,
				shimmer: props.loadingStyle === 'sweep' ? false : props.gridShimmer,
				shimmerSpeed: props.gridShimmerSpeed,
				shimmerStroke: props.gridShimmerStroke,
				stroke: props.gridStroke,
			}}
			areas={[
				{
					curve: curveNatural,
					dataKey: LOADING_DATA_KEY,
					fadeEdges: false,
					fill: 'transparent',
					fillOpacity: 0,
					loading: true,
					loadingStroke: props.stroke,
					loadingStrokeOpacity: props.strokeOpacity,
					loadingStyle: props.loadingStyle,
					showHighlight: false,
					showLine: true,
					stroke: 'transparent',
					strokeWidth: 2,
				},
			]}
		/>
	)
}
