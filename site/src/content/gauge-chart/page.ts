import type { DocPageData } from '../types'

import { BKLIT } from '../charts/api'
import Arc from './examples/arc'
import arc from './examples/arc.tsx?code'
import Linear from './examples/linear'
import linear from './examples/linear.tsx?code'

const page: DocPageData = {
	intro: `${BKLIT} The label animates with \`number-flow\` (optional peer).`,
	sections: [
		{
			title: 'Arc',
			text: '`value` (0 to 100) sets how many notches light up. The label is separate: it shows `centerValue`, which can be any related figure (here revenue), formatted with `formatOptions`, under `defaultLabel`. Change the value: the notches fill or drain one by one and the digits roll.',
			example: { Component: Arc, code: arc },
		},
		{
			title: 'Linear',
			text: '`orientation="linear"` lays the notches along a track. `notchLengthPercent` shortens them, `useGradient` colors them from `--chart-1` to `--chart-5`, and `labelPlacement` / `labelAlign` place the label around the track. A labelled linear gauge needs a fixed `width`: filling its parent, it clips the label to the height of the track, as in bklit.',
			example: { Component: Linear, code: linear },
		},
	],
	design: `- 40 notches by default, a quarter of the track left as gaps (\`spacing\` 25), on a 270° arc from 135° to 405°.
- Arc notches taper toward the centre; linear notches keep parallel sides (\`uniformWidth\`).
- On entrance each notch scales and fades in about its own centre on a spring, one after another along the track (\`enterStaggerScale\`).`,
	api: [
		{
			name: 'GaugeChart',
			props: [
				{
					name: 'value',
					type: 'number',
					description: 'Fill level, 0 to 100: the share of active notches.',
				},
				{
					name: 'orientation',
					type: "'arc' | 'linear'",
					default: "'arc'",
					description: 'Around an arc, or along a horizontal track.',
				},
				{
					name: 'totalNotches, spacing',
					type: 'number',
					default: '40, 25',
					description:
						'Notch count, and the percent of the track left as gaps.',
				},
				{
					name: 'notchCornerRadius, notchLengthPercent, notchWidthPercent, uniformWidth',
					type: 'number, boolean',
					description: 'Notch shape.',
				},
				{
					name: 'startAngle, endAngle',
					type: 'number',
					default: '135, 405',
					description: 'The arc in degrees (arc gauges).',
				},
				{
					name: 'centerValue, defaultLabel, prefix, suffix, formatOptions',
					type: 'number, string, Intl.NumberFormatOptions',
					description: 'The label, drawn only when `centerValue` is set.',
				},
				{
					name: 'labelPlacement, labelAlign',
					type: "'top' | 'bottom', 'start' | 'center' | 'end'",
					description: 'Where the label sits around a linear track.',
				},
				{
					name: 'activeFill, inactiveFill, useGradient, activeGradient, inactiveGradient',
					type: 'string, boolean, [string, string]',
					description:
						'Colors: `--chart-1` active and `--border` inactive by default, or a gradient.',
				},
				{
					name: 'activeFillOpacity, inactiveFillOpacity',
					type: 'number',
					default: '1, 0.8',
					description: 'Notch opacities.',
				},
				{
					name: 'width, height, minWidth, linearHeight',
					type: 'number',
					description:
						'Fixed size, or fill the parent (at least 300px arc, 200px linear).',
				},
			],
		},
	],
}

export default page
