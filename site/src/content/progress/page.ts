import type { DocPageData } from '../types'

import Basic from './examples/basic'
import basic from './examples/basic.tsx?code'
import Format from './examples/format'
import format from './examples/format.tsx?code'
import Indeterminate from './examples/indeterminate'
import indeterminate from './examples/indeterminate.tsx?code'
import Ring from './examples/ring'
import ring from './examples/ring.tsx?code'
import Vertical from './examples/vertical'
import vertical from './examples/vertical.tsx?code'

const page: DocPageData = {
	intro:
		'How far a task has come: a bar or a ring, determinate or not. Name it with `ProgressLabel` (or `aria-label`); `ProgressValue` shows the formatted value. For a reading that is not a task, such as storage used, use [Meter](/docs/meter).',
	sections: [
		{
			title: 'Basic',
			text: 'The label and value in a row above the capsule. The fill slides to each new value on a spring.',
			example: { Component: Basic, code: basic },
		},
		{
			title: 'Indeterminate',
			text: '`value={null}` when how far is unknown: the bar sweeps and the ring travels like the [Spinner](/docs/spinner). The first value after it lands at once, then changes spring as usual.',
			example: { Component: Indeterminate, code: indeterminate },
		},
		{
			title: 'Ring',
			text: "`ProgressCircle` draws the value as a ring on the spinner's box; `inline` lays the ring, label and value out in a row.",
			example: { Component: Ring, code: ring },
		},
		{
			title: 'Vertical',
			text: '`orientation="vertical"` stands the capsule up between the label and the value and fills it from the bottom. Give the root a height.',
			example: { Component: Vertical, code: vertical },
		},
		{
			title: 'Range and format',
			text: '`min`, `max`, `format` (Intl options or a function) and `locale` shape the value; `color` picks a status, `gray` or a brand bundle.',
			example: { Component: Format, code: format },
		},
	],
	design: `- The bar is a 6px capsule in the ink at 15%, with a full-size fill in the solid accent slid in from the start, never scaled, so its rounded end keeps its shape at every value.
- A value change slides the fill on the moderate spring (0.16s, no bounce), all in CSS on UI SDK's \`--progress-value\`.
- Indeterminate, a 40%-wide pill crosses the track every 2s; the ring travels on the same 2s loop while its arc breathes between 15% and 40% every 4s. Reduced motion turns both into a slow pulse.
- The ring sits in the control-height box of the density theme with round caps, 3px thick by default; its arc length springs to the value.
- Right to left, the bar fills from the right and the sweep runs leftward.
- The label row is 13px with the value muted and tabular. Value changes are announced politely through a live node beside the progressbar.
- Forced colors outline the track and paint the fill in the system highlight.`,
	api: [
		{
			name: 'Progress',
			sdk: 'progress',
			props: [
				{
					name: 'orientation',
					type: "'horizontal' | 'vertical'",
					default: "'horizontal'",
					description:
						'`vertical` stands the capsule up between the label and the value and fills it from the bottom.',
				},
				{
					name: 'inline',
					type: 'boolean',
					default: 'false',
					description:
						'Lays the label, ring and value out in a row (a circular progress).',
				},
				{
					name: 'color',
					type: "'danger' | 'success' | 'warning' | 'info' | 'gray' | brand bundle",
					description: "The accent. Omitted, it follows the region's brand.",
				},
				{
					name: 'highContrast',
					type: 'boolean',
					default: 'false',
					description: 'Step 12 for the solid fill and text.',
				},
				{
					name: 'size',
					type: "'default' | 'compact'",
					description:
						'Pins the progress to one density step; omitted, it follows the size theme.',
				},
				{
					name: 'styles',
					type: 'StyleArg',
					description:
						"StyleX overrides for the root, composed after Glaze's. Every part takes `styles` too.",
				},
			],
		},
		{
			name: 'ProgressCircle',
			sdk: 'progress',
			description:
				"The ring, in place of `ProgressTrack`. It takes the track's props.",
			props: [
				{
					name: 'size',
					type: 'number',
					description:
						"Box in px; omitted, the density theme's control height.",
				},
				{
					name: 'thickness',
					type: 'number',
					default: '3',
					description: 'Ring thickness in px.',
				},
				{
					name: 'children',
					type: '—',
					description: 'Withheld: Glaze draws the ring and its arc.',
				},
			],
		},
	],
}

export default page
