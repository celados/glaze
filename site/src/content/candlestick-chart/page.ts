import type { DocPageData } from '../types'

import { BKLIT } from '../charts/api'
import Basic from './examples/basic'
import basic from './examples/basic.tsx?code'
import Legend from './examples/legend'
import legend from './examples/legend.tsx?code'

const page: DocPageData = {
	intro: BKLIT,
	sections: [
		{
			title: 'Basic',
			text: 'Each row is one period: `open`, `high`, `low`, `close` and a `date`. A candle rises (close above open) or falls, and hover dims the others to `fadedOpacity`.',
			example: { Component: Basic, code: basic },
		},
		{
			title: 'Legend and reference area',
			text: '`legendHover` takes `0` for the rising candles and `1` for the falling ones, so a two-row `ChartLegend` filters them. `referenceAreas` shades a price band behind the candles.',
			example: { Component: Legend, code: legend },
		},
	],
	design: `- Candles reveal by splitting from their centre outward, the body and the wick together.
- Hover dims every other candle and shows a crosshair, a dot on the close, the date pill and an open/high/low/close panel.
- Candle width follows the spacing between periods (\`candleGap\` 0.2 of the slot) unless \`candleWidth\` fixes it.`,
	api: [
		{
			name: 'CandlestickChart',
			props: [
				{
					name: 'data, xDataKey',
					type: "OHLCDataPoint[], string = 'date'",
					description:
						'One row per period: `open`, `high`, `low`, `close` and its time.',
				},
				{
					name: 'candlestick',
					type: 'CandlestickProps | boolean',
					description:
						'Candle colors and `fadedOpacity` for the candles hover dims.',
				},
				{
					name: 'candleGap, candleWidth',
					type: 'number',
					default: '0.2, —',
					description:
						'Gap between candles as a share of the slot, or a fixed body width in px.',
				},
				{
					name: 'grid, xAxis, yAxis, tooltip',
					type: 'object | boolean',
					description: 'The layers, `true` for the defaults.',
				},
				{
					name: 'referenceAreas',
					type: 'readonly ReferenceAreaProps[]',
					description: 'Price or time bands across the plot.',
				},
				{
					name: 'legendHover',
					type: '0 | 1 | null',
					description:
						'Keeps the rising (`0`) or falling (`1`) candles and dims the rest; `null` dims nothing.',
				},
				{
					name: 'xDomain, xDomainSlotCount',
					type: '[Date, Date], number',
					description: 'Brush zoom, as on the line chart.',
				},
				{
					name: 'aspectRatio, ariaLabel',
					type: 'string',
					default: "'2 / 1'",
					description: 'Shape and accessible name.',
				},
			],
		},
	],
}

export default page
