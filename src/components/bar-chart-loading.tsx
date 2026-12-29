// bklit's BarChartLoading (ported from bklit-tanstack-charts, MIT, migrated/charts/bar-chart-loading.tsx at 9bdabac): a thin shortcut for `<BarChart status="loading" />`.
import type { ChartMargin } from '../charts/kit'

import { BarChart } from './bar-chart'

const EMPTY_DATA: readonly Record<string, unknown>[] = []

export interface BarChartLoadingProps {
	/**
	 * Space around the plot area in pixels. Missing sides use the default.
	 * @default { top: 40, right: 40, bottom: 40, left: 40 }
	 */
	readonly margin?: Partial<Readonly<ChartMargin>>
	/**
	 * CSS aspect ratio of the placeholder, as `"width / height"`.
	 * @default "2 / 1"
	 */
	readonly aspectRatio?: string
	/**
	 * Extra CSS class name for the placeholder container.
	 * @default ""
	 */
	readonly class?: string
}

/** Ready-made loading placeholder for a bar chart: shorthand for `<BarChart status="loading" />` with no data, drawing the shimmering skeleton bars. */
export function BarChartLoading(props: BarChartLoadingProps) {
	return (
		<BarChart
			aspectRatio={props.aspectRatio ?? '2 / 1'}
			class={props.class ?? ''}
			data={EMPTY_DATA}
			margin={props.margin}
			status="loading"
		/>
	)
}
