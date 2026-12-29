import type { DocPageData } from '../types'

import { EFFECT_UI } from '../charts/api'
import Bars from './examples/bars'
import bars from './examples/bars.tsx?code'
import Dots from './examples/dots'
import dots from './examples/dots.tsx?code'
import Rings from './examples/rings'
import rings from './examples/rings.tsx?code'

const page: DocPageData = {
	intro: EFFECT_UI,
	sections: [
		{
			title: 'Dots on a clock',
			text: 'Rows are equal angular bins, here the 24 hours of a day; `series` stack within each bin. `layers` paint in order: the `axis`, a `dot-bar` of stacked dot rows, and the `scrubber` at the selected bin. Hours whose series are all `null` are the future: with `ghostDataKey` their forecast shows as faint dots. `center` reads the selected hour (comparing it with the forecast), and `legend` totals each series; hovering a legend row isolates its series.',
			example: { Component: Dots, code: dots },
		},
		{
			title: 'Bars and a line',
			text: 'Layers combine: radial `bar`s stack the series outward, a dashed `line` traces another column around the circle. `valueKeys` brings that column into the value domain. Hover, or focus the chart and use the arrow keys to move the scrubber.',
			example: { Component: Bars, code: bars },
		},
		{
			title: 'Angular rings',
			text: '`orientation="angular"` turns each row into a concentric ring and the values into arcs; `startAngle` and `endAngle` (degrees) open a half circle, and the view crops to it. `ring-bar` stacks the series along each ring; `center.detailValueKey` and `detailTotalKey` write the selected ring\'s "used of capacity".',
			example: { Component: Rings, code: rings },
		},
	],
	design: `- Bins enter around the circle with a staggered reveal; the scrubber moves between bins on a spring. Reduced motion turns both off, as does \`animate={false}\`.
- Selection dims every other bin's marks to \`fadedOpacity\` (0.35); a legend hover dims the other series instead.
- The geometry is fractions of the radius (\`layout\`): the center statistic inside 0.37, the value band from 0.408 to 0.83, labels at 0.955.
- \`maxWidth\` (640px by default) caps the host; the chart scales down with its container.`,
	api: [
		{
			name: 'RadialChart',
			description:
				'Forwards native attributes (`id`, `data-*`, handlers) to its host.',
			props: [
				{
					name: 'id, ariaLabel',
					type: 'string',
					description:
						'Required: `id` scopes the SVG patterns, `ariaLabel` names the chart.',
				},
				{
					name: 'data, xDataKey',
					type: "rows, string = 'time'",
					description:
						'One row per bin (or ring); `null` marks a missing or future value.',
				},
				{
					name: 'series',
					type: 'readonly RadialSeries[]',
					description:
						'`{ dataKey, label?, color?, opacity?, rampFrom? }`, in stacking and legend order.',
				},
				{
					name: 'layers',
					type: 'readonly RadialLayer[]',
					description:
						'`{ kind, props }` with `kind` one of `axis`, `dot-bar`, `bar`, `ring-bar`, `line`, `area`, `scrubber`; painted in order.',
				},
				{
					name: 'angleType, orientation',
					type: "'clock' | 'time' | 'band', 'radial' | 'angular'",
					default: "'clock', 'radial'",
					description:
						'How bins are labelled, and whether rows are angular bins or concentric rings.',
				},
				{
					name: 'startAngle, endAngle, fitArc',
					type: 'number, number, boolean',
					description:
						"The sweep in degrees clockwise from 12 o'clock, and whether a partial arc crops the view.",
				},
				{
					name: 'nowIndex, trackNow',
					type: 'number, boolean',
					description:
						'The current bin, and whether all-null bins count as the future.',
				},
				{
					name: 'maxValue, minValue, valueKeys, niceValues',
					type: "number | 'auto' | 'stacked', …",
					description: 'The value domain.',
				},
				{
					name: 'center, legend',
					type: 'RadialCenter, { showValues?, suffix? }',
					description:
						'The center statistic and the series legend; omitted, neither renders.',
				},
				{
					name: 'hoveredIndex, onHoverChange',
					type: 'number | null, (index) => void',
					description: 'Controlled selection of a bin or ring.',
				},
				{
					name: 'animate, maxWidth, ringGap, layout',
					type: 'boolean, number, number, object',
					default: 'true, 640, 0.3',
					description: 'Motion, size and geometry.',
				},
			],
		},
	],
}

export default page
