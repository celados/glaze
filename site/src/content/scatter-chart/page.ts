import type { DocPageData } from '../types'

import { BKLIT } from '../charts/api'
import Basic from './examples/basic'
import basic from './examples/basic.tsx?code'
import Styled from './examples/styled'
import styled from './examples/styled.tsx?code'

const page: DocPageData = {
	intro: BKLIT,
	sections: [
		{
			title: 'Basic',
			text: 'Each entry of `series` plots one column of `data` against the time axis, one point per row. Hover a point, or move with the arrow keys: the other points blur and dim.',
			example: { Component: Basic, code: basic },
		},
		{
			title: 'Styled points',
			text: 'A series sets its point `radius`, `fill`, `stroke` and `outlineWidth`; `yGradient` shades points by their value, and `fadeOnHover: false` keeps a series at full strength while another is hovered.',
			example: { Component: Styled, code: styled },
		},
	],
	design: `- Points reveal with a staggered pop across the x axis on entrance.
- Hover emphasis blurs and dims every point but the focused row's, so the active pair reads at once.
- The crosshair, the date pill and the floating panel are the same as the line chart's.`,
	api: [
		{
			name: 'ScatterChart',
			props: [
				{
					name: 'data, xDataKey',
					type: "rows, string = 'date'",
					description: 'One row per x value, one column per series.',
				},
				{
					name: 'series',
					type: 'readonly ScatterSeriesProps[]',
					description:
						'The point series: `dataKey`, `radius`, `fill`, `stroke`, `outlineWidth`, `yGradient`, `fadeOnHover`.',
				},
				{
					name: 'grid, xAxis, yAxis, tooltip',
					type: 'object | boolean',
					description: 'The layers, `true` for the defaults.',
				},
				{
					name: 'gradients',
					type: 'readonly ChartGradientSpec[]',
					description: 'Gradients a series references as `url(#id)`.',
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
