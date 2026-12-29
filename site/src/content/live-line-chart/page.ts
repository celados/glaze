import type { DocPageData } from '../types'

import { BKLIT } from '../charts/api'
import Basic from './examples/basic'
import basic from './examples/basic.tsx?code'
import Momentum from './examples/momentum'
import momentum from './examples/momentum.tsx?code'

const page: DocPageData = {
	intro: BKLIT,
	sections: [
		{
			title: 'Basic',
			text: "`data` is the stream, oldest first: `{ time, value }` with `time` in seconds. Append samples as they arrive and pass the latest as `value`; the chart scrolls a `window` of seconds (30 by default) and eases the line, its pulsing tip and the value badge toward it. Hover to scrub with the crosshair. The example starts its samples in the browser, so the time axis is the reader's clock.",
			example: { Component: Basic, code: basic },
		},
		{
			title: 'Momentum and pause',
			text: '`line.momentumColors` colors the line by its recent direction (up, down, flat). `exaggerate` tightens the y range around the data; `paused` freezes the scrolling while samples keep arriving.',
			example: { Component: Momentum, code: momentum },
		},
	],
	design: `- The displayed value and the y range ease toward their targets every frame (\`lerpSpeed\` 0.08), so a new sample never jumps.
- The tip pulses at the newest point; \`nowOffsetUnits\` leaves room ahead of it, in x-tick units.
- The time labels roll with the window instead of re-rendering.`,
	api: [
		{
			name: 'LiveLineChart',
			props: [
				{
					name: 'data',
					type: 'readonly LiveLinePoint[]',
					description:
						'`{ time, value }` samples, oldest first, `time` in seconds.',
				},
				{
					name: 'value',
					type: 'number',
					description: 'The latest value; the display eases toward it.',
				},
				{
					name: 'window, numXTicks, nowOffsetUnits',
					type: 'number',
					default: '30, 5, 0',
					description:
						'Visible seconds, x labels, and the space ahead of "now".',
				},
				{
					name: 'exaggerate, lerpSpeed',
					type: 'boolean, number',
					default: 'false, 0.08',
					description: 'A tight y range, and how fast value and range ease.',
				},
				{
					name: 'paused',
					type: 'boolean',
					default: 'false',
					description: 'Freeze the scrolling.',
				},
				{
					name: 'line',
					type: 'LiveLineConfig | boolean',
					description:
						'The line, its fill, pulsing dot and badge: `dataKey`, `stroke`, `formatValue`, `pulse`, `momentumColors`…',
				},
				{
					name: 'xAxis, yAxis, tooltip',
					type: 'object | boolean',
					description:
						'Rolling time labels, value labels (`position`, `formatValue`), the crosshair and panel.',
				},
				{
					name: 'margin, style, ariaLabel',
					type: '…',
					description: 'Give the chart a height through `style`.',
				},
			],
		},
	],
}

export default page
