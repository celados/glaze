import type { DocPageData } from '../types'

import { BKLIT, timeSeriesProps } from '../charts/api'
import Basic from './examples/basic'
import basic from './examples/basic.tsx?code'
import Brush from './examples/brush'
import brush from './examples/brush.tsx?code'
import Legend from './examples/legend'
import legend from './examples/legend.tsx?code'
import Projection from './examples/projection'
import projection from './examples/projection.tsx?code'

const page: DocPageData = {
	intro: BKLIT,
	sections: [
		{
			title: 'Basic',
			text: 'Each entry of `lines` draws one column of `data`. A line can turn dashed from a row on (`dashFromIndex`), for a provisional tail, or show its points (`showMarkers`). `chartMarkers` puts events along the top (markers on one date cluster under a count), and `referenceAreas` shades a target band behind the series.',
			example: { Component: Basic, code: basic },
		},
		{
			title: 'Legend',
			text: "`ChartLegend` (`@celados/glaze/chart-legend`) lists the series. Its hovered row goes to the chart's `legendHover`, and every other series dims.",
			example: { Component: Legend, code: legend },
		},
		{
			title: 'Brush',
			text: "`ChartBrushLayout` (`@celados/glaze/chart-brush-layout`) stacks the main chart over a brush strip. The strip is a second chart with `brush`; drag or resize its window and the main chart zooms through `xDomain`. Give the layout a height: both charts fill it with `aspectRatio: 'unset'`.",
			example: { Component: Brush, code: brush },
		},
		{
			title: 'Projection',
			text: '`buildProjectionPath` (`@celados/glaze/projection-path`) returns the points of a forecast after the last row: toward a target value, along a linear regression, or continuing the last segment. Pass them to `projectionLines`; `terminalMarkers` rings the point they start from.',
			example: { Component: Projection, code: projection },
		},
	],
	design: `- The line draws in from the left on entrance (1100ms by default); a data change morphs the path and animates the y domain.
- Hover highlights the segment around the crosshair; a legend hover dims every other series instead.
- Event markers cluster by date into one circle with a count badge, and open into a tooltip on hover.
- \`LineChartLoading\` and \`status="loading"\` draw a skeleton line pulsing (or swept) over a shimmering grid.`,
	api: [
		{
			name: 'LineChart',
			props: [
				{
					name: 'lines',
					type: 'readonly LineConfig[]',
					description:
						'The series, painted in order: `dataKey`, `stroke`, `strokeWidth`, `curve`, `fadeEdges`, `showMarkers`, `markers`, `dashFromIndex`, `dashArray`, `showHighlight`, `loadingStyle`…',
				},
				...timeSeriesProps,
			],
		},
		{
			name: 'ChartLegend',
			props: [
				{
					name: 'items',
					type: 'readonly LegendItem[]',
					description: '`{ label, value, color, maxValue? }` per row.',
				},
				{
					name: 'hoveredIndex, onHover',
					type: 'number | null, (index) => void',
					description: "The hovered row, shared with a chart's `legendHover`.",
				},
				{
					name: 'showProgress',
					type: 'boolean',
					default: 'false',
					description: 'A progress bar under each item that has a `maxValue`.',
				},
				{
					name: 'showMarker, showValue, showPercentage',
					type: 'boolean',
					description:
						'The dot, the value, and the share of `maxValue` (defaults to `showProgress`).',
				},
				{
					name: 'title, formatValue',
					type: 'string, (value) => string',
					description: 'A heading, and the value format (en-US grouping).',
				},
				{
					name: 'renderItem',
					type: '(row) => JSX.Element',
					description:
						'Renders each row yourself; the `show*` options are then ignored.',
				},
			],
		},
		{
			name: 'ChartBrushLayout',
			props: [
				{
					name: 'data, xDataKey',
					type: 'rows, string',
					description:
						'The full dataset; the brushed range starts as its extent.',
				},
				{
					name: 'enabled',
					type: 'boolean',
					description:
						'Off, the main chart shows everything and no strip renders.',
				},
				{
					name: 'height',
					type: 'number',
					description: 'Height of the brush strip in px.',
				},
				{
					name: 'children, brushStrip',
					type: '(layout) => JSX.Element',
					description:
						'The main chart and the strip, each given `xDomain`, `xDomainSlotCount`, `brushSelection` and `onBrushSelectionChange`.',
				},
				{
					name: 'fitMainContent, xExtentMax',
					type: 'boolean, Date',
					description:
						'Pack both at the top instead of filling the height; extend the range past the last row.',
				},
			],
		},
		{
			name: 'buildProjectionPath',
			description:
				'Options of the function; it returns the points for `projectionLines[].data`.',
			props: [
				{
					name: 'sourceData, seriesKey, xDataKey',
					type: 'rows, string, string',
					description: 'The rows and the series to extend.',
				},
				{
					name: 'mode',
					type: "'target' | 'auto' | 'manual'",
					description:
						'Toward `endValue`, by `autoMethod` (`linearRegression` or `lastSegment`), or through your `points`.',
				},
				{
					name: 'horizonPoints, pathDensity',
					type: "number, 'stepped' | 'endpoints'",
					description:
						'How many rows ahead, and whether to emit every step or only the ends.',
				},
			],
		},
	],
}

export default page
