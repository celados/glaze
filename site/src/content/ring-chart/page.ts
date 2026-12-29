import type { DocPageData } from '../types'

import { BKLIT, hoverProps } from '../charts/api'
import Arc from './examples/arc'
import arc from './examples/arc.tsx?code'
import Basic from './examples/basic'
import basic from './examples/basic.tsx?code'

const page: DocPageData = {
	intro: `${BKLIT} The centre readout animates with \`number-flow\` (optional peer).`,
	sections: [
		{
			title: 'Basic',
			text: "Each item is a ring, innermost first, filled to `value / maxValue` over a faint track. `center` shows the sum of the values, or the hovered ring's value and label.",
			example: { Component: Basic, code: basic },
		},
		{
			title: 'Geometry',
			text: "`strokeWidth` and `ringGap` set the ring thickness and spacing; `startAngle` and `endAngle` (radians) open the rings into an arc. `rings` overrides one ring's `color`, `lineCap` or `animate`.",
			example: { Component: Arc, code: arc },
		},
	],
	design: `- Rings fill in one after another from the inside out on entrance.
- Hover scales the hovered ring to 1.03 and pushes the rings outside it to 1.02 on a spring, so a reversal keeps its velocity; the other rings dim and the centre rolls to the ring's value.
- Default geometry: 12px rings, 6px apart, the innermost at a 60px radius.`,
	api: [
		{
			name: 'RingChart',
			props: [
				{
					name: 'data',
					type: 'readonly RingData[]',
					description:
						'`{ label, value, maxValue, color }` per ring, innermost first.',
				},
				{
					name: 'size',
					type: 'number',
					description:
						'Width and height in px; omitted, it fills the parent, square.',
				},
				{
					name: 'strokeWidth, ringGap, baseInnerRadius',
					type: 'number',
					default: '12, 6, 60',
					description:
						'Ring thickness, the gap between rings, the innermost radius.',
				},
				{
					name: 'startAngle, endAngle',
					type: 'number',
					description:
						"The sweep in radians; a full circle from 12 o'clock by default.",
				},
				{
					name: 'rings',
					type: 'readonly RingProps[]',
					description: 'Per-ring `color`, `lineCap`, `animate`, by `index`.',
				},
				{
					name: 'center',
					type: 'RingCenterProps | boolean',
					description: 'The sum, or the hovered ring, in the middle.',
				},
				...hoverProps('ring'),
				{
					name: 'ariaLabel',
					type: 'string',
					default: "'Ring chart'",
					description: 'Accessible name.',
				},
			],
		},
	],
}

export default page
