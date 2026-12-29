import type { DocPageData } from '../types'

import { BKLIT, timeSeriesProps } from '../charts/api'
import Background from './examples/background'
import background from './examples/background.tsx?code'
import Basic from './examples/basic'
import basic from './examples/basic.tsx?code'
import Loading from './examples/loading'
import loading from './examples/loading.tsx?code'
import Pattern from './examples/pattern'
import pattern from './examples/pattern.tsx?code'
import Placeholder from './examples/placeholder'
import placeholder from './examples/placeholder.tsx?code'

const page: DocPageData = {
	intro: BKLIT,
	sections: [
		{
			title: 'Basic',
			text: 'Each entry of `areas` fills one column of `data`, painted in order. `fadeEdges` fades the fill out at both ends of the x axis. Hover, or focus the chart and use the arrow keys.',
			example: { Component: Basic, code: basic },
		},
		{
			title: 'Pattern fill',
			text: '`patternAreas` fills a series with a pattern instead of a gradient; pair it with an unfilled area for the crisp stroke.',
			example: { Component: Pattern, code: pattern },
		},
		{
			title: 'Background',
			text: '`background` fills the plot behind the series with a pattern preset (`pattern`, `color`, `opacity`), faded out toward its edges (`fadeHorizontal`, `fadeVertical`).',
			example: { Component: Background, code: background },
		},
		{
			title: 'Loading',
			text: '`status="loading"` draws a skeleton area over a shimmering grid; `loadingStyle` on the series picks a pulse or a sweep. Turning `status` to `"ready"` reveals the data on the same chart.',
			example: { Component: Loading, code: loading },
		},
		{
			title: 'Placeholder',
			text: '`AreaChartLoading` (`@celados/glaze/area-chart-loading`) is the same skeleton on its own, for before the data or the chart can mount.',
			example: { Component: Placeholder, code: placeholder },
		},
	],
	design: `- The series reveal left to right on entrance (1100ms by default, \`animationDuration\`); a data change animates the y domain to the new scale instead of jumping (\`yDomainTween\`).
- The crosshair follows the pointer with spring damping and snaps to rows under the arrow keys; the date pill rides the bottom of the plot.
- Fills are vertical gradients that fade toward the baseline (\`fillOpacity\` at the top); \`fadeEdges\` also fades them horizontally at both ends.`,
	api: [
		{
			name: 'AreaChart',
			props: [
				{
					name: 'areas',
					type: 'readonly AreaConfig[]',
					description:
						'The filled series, painted in order: `dataKey`, `fill`, `fillOpacity`, `stroke`, `strokeWidth`, `fadeEdges`, `loadingStyle`…',
				},
				{
					name: 'patternAreas',
					type: 'readonly PatternAreaConfig[]',
					description:
						'Series filled with a pattern (`patternPreset`, `patternColor`), painted after `areas`.',
				},
				{
					name: 'background',
					type: 'BackgroundConfig',
					description:
						'A pattern preset behind the plot: `pattern`, `color`, `opacity`, `fadeHorizontal`, `fadeVertical`.',
				},
				...timeSeriesProps,
			],
		},
		{
			name: 'AreaChartLoading',
			props: [
				{
					name: 'loadingStyle',
					type: "'pulse' | 'sweep'",
					default: "'pulse'",
					description:
						'A bright segment travelling along the line, or a soft diagonal shimmer across it.',
				},
				{
					name: 'label',
					type: 'string',
					default: "'Loading'",
					description:
						'Centered text with a shimmer; an empty string hides it.',
				},
				{
					name: 'aspectRatio, margin',
					type: 'string, Partial<ChartMargin>',
					description:
						"As on the chart, so the placeholder takes the chart's place.",
				},
				{
					name: 'gridShimmer, stroke, gridStroke',
					type: 'boolean, string',
					description:
						'The grid shimmer (off for `sweep`) and the skeleton colors.',
				},
			],
		},
	],
}

export default page
