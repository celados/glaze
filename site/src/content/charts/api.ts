// API rows the chart pages share (this folder is the charts overview's; the
// glob in pages.ts reads only meta.ts and page.ts).

type Prop = {
	name: string
	type: string
	default?: string
	description: string
}

/** Props every time-series chart (area, line, composed, profit/loss) takes. */
export const timeSeriesProps: Prop[] = [
	{
		name: 'data',
		type: 'readonly ChartDatum[]',
		description:
			'The rows: the x value under `xDataKey` and one number per series under its `dataKey`.',
	},
	{
		name: 'xDataKey',
		type: 'string',
		default: "'date'",
		description:
			'Key of the x value: a `Date`, or anything `new Date()` accepts.',
	},
	{
		name: 'grid',
		type: 'GridProps | boolean',
		description: 'Grid lines behind the series. `true` draws the default grid.',
	},
	{
		name: 'xAxis',
		type: 'XAxisConfig | boolean',
		description: 'The x axis tick labels.',
	},
	{
		name: 'yAxis',
		type: 'YAxisConfig | YAxisConfig[] | boolean',
		description: 'The y axis tick labels; an array for several axes.',
	},
	{
		name: 'tooltip',
		type: 'CartesianTooltipProps | boolean',
		description:
			'Crosshair, series dots, date pill and the floating panel, on hover and arrow keys.',
	},
	{
		name: 'status',
		type: "'loading' | 'ready'",
		default: "'ready'",
		description:
			'`"loading"` draws the skeleton and ignores the pointer; `"ready"` reveals the data on the same instance.',
	},
	{
		name: 'aspectRatio',
		type: 'string | number',
		default: "'2 / 1'",
		description:
			"The chart's aspect ratio on the container's width. `style={{ aspectRatio: 'unset', height }}` gives it a fixed height.",
	},
	{
		name: 'margin',
		type: 'Partial<ChartMargin>',
		default: '40 on each side',
		description: 'Space around the plot for the axis labels and the tooltip.',
	},
	{
		name: 'legendHover',
		type: 'number | null',
		description:
			'Series index a legend hovers: every other series dims. Pair with `ChartLegend`.',
	},
	{
		name: 'referenceAreas, chartMarkers, terminalMarkers, projectionLines',
		type: 'arrays',
		description:
			'Bands bounded by y and x values, event markers along the top, a ring on the last point, forecast paths after it.',
	},
	{
		name: 'bands, weekends, deadlines, trendLines',
		type: 'arrays',
		description:
			"The guides (Effect UI's): a range between two columns, shaded weekends, a deadline rule, a least-squares fit.",
	},
	{
		name: 'segment, brush',
		type: 'object | boolean',
		description:
			'A drag selection across the plot; or the brush window that makes the chart a brush strip.',
	},
	{
		name: 'xDomain, xDomainSlotCount',
		type: '[Date, Date], number',
		description:
			'The visible x range (brush zoom) and the full length it is a part of.',
	},
	{
		name: 'onFocusChange',
		type: '(row: Row | null) => void',
		description:
			'The focused row (hover or keyboard), or `null` when focus leaves.',
	},
	{
		name: 'animationDuration',
		type: 'number',
		default: '1100',
		description: 'The entrance reveal in milliseconds; `0` skips it.',
	},
	{
		name: 'ariaLabel, ariaDescription',
		type: 'string',
		description: "The chart's accessible name and description.",
	},
]

/** The polar charts' controlled hover. */
export const hoverProps = (item: string): Prop[] => [
	{
		name: 'hoveredIndex',
		type: 'number | null',
		description: `The hovered ${item}, controlled. \`null\` for none; leave it \`undefined\` to let the chart manage hover.`,
	},
	{
		name: 'onHoverChange',
		type: '(index: number | null) => void',
		description: `The hovered or keyboard-focused ${item}, or \`null\` when hover ends.`,
	},
]

export const BKLIT =
	"Design from [bklit-ui](https://github.com/bklit/bklit-ui)'s charts (MIT © uixmat), through the TanStack Charts migration [bklit-tanstack-charts](https://github.com/toomingos/bklit-tanstack-charts-migration)."

export const EFFECT_UI =
	'Design from [Effect UI](https://github.com/Poggen/fluid-effect-ui) (MIT © Fluid Functionalism Foldkit).'
