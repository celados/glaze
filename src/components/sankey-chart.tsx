// bklit's SankeyChart (ported from bklit-tanstack-charts, MIT, migrated/charts/sankey-chart.tsx at 9bdabac) with its `SankeyLink`, `SankeyNode` and `SankeyTooltip` children as data props.
import { createMemo } from 'solid-js'

import type { SankeyChartProps } from '../charts/sankey'

import { SankeyShell, sankeyTable } from '../charts/sankey'

export type {
	SankeyChartProps,
	SankeyData,
	SankeyLabelOrientation,
	SankeyLinkDatum,
	SankeyLinkProps,
	SankeyMargin,
	SankeyNodeDatum,
	SankeyNodeProps,
	SankeyPropLink,
	SankeyPropNode,
	SankeyTooltipProps,
} from '../charts/sankey'

/**
 * Flow diagram of nodes joined by weighted links. `link`, `node` and `tooltip` configure flows, node bars/labels and the hover card.
 * It server-renders and replays its enter animation after hydration. Hovering or keyboard-focusing a node or flow dims everything not connected to it.
 */
export function SankeyChart(props: SankeyChartProps) {
	const table = createMemo(() => sankeyTable(props))
	return <SankeyShell {...props} table={table()} />
}
