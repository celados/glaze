import type { DocPageData } from '../types'

import { BKLIT, hoverProps } from '../charts/api'
import Basic from './examples/basic'
import basic from './examples/basic.tsx?code'
import Donut from './examples/donut'
import donut from './examples/donut.tsx?code'
import Fluid from './examples/fluid'
import fluid from './examples/fluid.tsx?code'

const page: DocPageData = {
	intro: `${BKLIT} The centre readout animates with \`number-flow\` (optional peer).`,
	sections: [
		{
			title: 'Basic',
			text: 'Each item is a slice: `value` sets its share of the total, `color` its fill. Hover or arrow through the slices: the active one moves out by `hoverOffset`.',
			example: { Component: Basic, code: basic },
		},
		{
			title: 'Donut',
			text: "A positive `innerRadius` makes a donut and leaves room for `center`: the total at rest, the hovered slice's value and label on hover, its digits rolling between them. `slices` overrides one slice's `hoverEffect` (`'translate'`, `'grow'`, `'none'`) or `hoverOffset`.",
			example: { Component: Donut, code: donut },
		},
		{
			title: 'Fluid size',
			text: 'Without `size` the chart fills its parent and stays square.',
			example: { Component: Fluid, code: fluid },
		},
	],
	design: `- Slices sweep in one after another from 12 o'clock (\`enterStaggerScale\` scales the delay).
- A hovered slice slides out along its bisector (10px by default); the pie reserves that much padding so it is never clipped.
- The centre value rolls its digits from the total to the slice and back.`,
	api: [
		{
			name: 'PieChart',
			props: [
				{
					name: 'data',
					type: 'readonly PieData[]',
					description: '`{ label, value, color }` per slice, in order.',
				},
				{
					name: 'size',
					type: 'number',
					description:
						'Width and height in px; omitted, it fills the parent, square.',
				},
				{
					name: 'innerRadius',
					type: 'number',
					default: '0',
					description: 'A positive value makes a donut.',
				},
				{
					name: 'padAngle, cornerRadius',
					type: 'number',
					default: '0',
					description:
						'Gap between slices in radians, and the slice corner radius in px.',
				},
				{
					name: 'startAngle, endAngle',
					type: 'number',
					description:
						"The sweep in radians; a full circle from 12 o'clock by default.",
				},
				{
					name: 'hoverOffset',
					type: 'number',
					default: '10',
					description: 'How far a hovered slice moves out (or grows).',
				},
				{
					name: 'slices',
					type: 'readonly PieSliceProps[]',
					description:
						'Per-slice `hoverEffect`, `hoverOffset`, `fill`, `animate`, by `index`.',
				},
				{
					name: 'center',
					type: 'PieCenterProps | boolean',
					description:
						'The total, or the hovered slice, in the hole: `defaultLabel`, `formatOptions`, `prefix`, `suffix`. Needs `innerRadius`.',
				},
				...hoverProps('slice'),
				{
					name: 'enterStaggerScale',
					type: 'number',
					default: '1',
					description: '`0` starts every slice together.',
				},
				{
					name: 'ariaLabel',
					type: 'string',
					default: "'Pie chart'",
					description: 'Accessible name.',
				},
			],
		},
	],
}

export default page
