import type { DocPageData } from '../types'

import { EFFECT_UI, timeSeriesProps } from '../charts/api'
import Basic from './examples/basic'
import basic from './examples/basic.tsx?code'
import Colors from './examples/colors'
import colors from './examples/colors.tsx?code'

const page: DocPageData = {
	intro: `${EFFECT_UI} It is the line chart's shell with one series split at zero.`,
	sections: [
		{
			title: 'Basic',
			text: 'One series, `line.dataKey`, drawn green above zero and red below; the color changes exactly where the line crosses zero. A highlighted grid row at `0` (`highlightRowValues`) marks the break-even line.',
			example: { Component: Basic, code: basic },
		},
		{
			title: 'Colors',
			text: "`positiveColor` and `negativeColor` replace the two defaults; `strokeWidth` and `curve` shape the line. The other layers are the line chart's.",
			example: { Component: Colors, code: colors },
		},
	],
	design: `- The split is exact: the stroke is a vertical gradient with a hard stop at the zero line, so the color changes where the line crosses zero, not at the nearest point.
- Everything else (entrance, crosshair, tooltip, keyboard) behaves as on the line chart.`,
	api: [
		{
			name: 'ProfitLossLine',
			props: [
				{
					name: 'line',
					type: 'ProfitLossLineConfig',
					description:
						'The series to split: `dataKey`, `positiveColor`, `negativeColor`, `strokeWidth`, `curve`.',
				},
				...timeSeriesProps,
			],
		},
	],
}

export default page
