import type { DocPageData } from '../types'

import Nested from './examples/nested'
import nested from './examples/nested.tsx?code'
import Network from './examples/network'
import network from './examples/network.tsx?code'
import Tones from './examples/tones'
import tones from './examples/tones.tsx?code'
import Zoom from './examples/zoom'
import zoom from './examples/zoom.tsx?code'

const page: DocPageData = {
	intro:
		'A waterfall lays spans on one shared time axis: the requests of a page load, the spans of a trace. Each span is a row with its name, any data columns and a bar placed by its `start` and `duration`. It is one tab stop: Up and Down move between rows, Right expands a row or moves into its cells (the bar reads out when its span starts and how long it takes), Left steps back out, and Enter or Space selects. Name it with `aria-label`.',
	sections: [
		{
			title: 'Network requests',
			text: '`items` are the spans, in milliseconds on one clock. `columns` adds data columns between the name and the timeline, `marks` draws moments across every row (DOMContentLoaded), and `maxTicks` caps the axis (a narrow one shows fewer, so labels never overlap). `getBarLabel` names each bar for assistive technology; `value` and `onValueChange` hold the selected span.',
			example: { Component: Network, code: network },
		},
		{
			title: 'Status tones',
			text: '`getTone` fills a bar with a status color per span (`danger`, `warning`, `success`, `info`), so a failed or slow request stands out; `undefined` keeps the neutral fill.',
			example: { Component: Tones, code: tones },
		},
		{
			title: 'Nested spans',
			text: 'A span with `children` is a row that expands and collapses; only the rows that show are rendered. `format` takes `Intl.NumberFormat` options for the axis and labels. A controller from `createWaterfallController()` expands, collapses, selects and reveals spans from outside.',
			example: { Component: Nested, code: nested },
		},
		{
			title: 'Zoom',
			text: '`range` sets the window of time the axis shows; bars outside it shrink to the edge. Zoom and pan by changing it.',
			example: { Component: Zoom, code: zoom },
		},
	],
	design: `- Rows are flat siblings of one grid that shares its columns through \`subgrid\`, so the name, the data columns and the timeline line up without measuring.
- One fluid hover surface glides between rows; the selected row sits on the active fill.
- A bar is a 6px pill (2px at least), muted at rest and foreground when its row is selected; a tone swaps in that role's solid color. A keyboard-focused bar draws a 2px focus ring.
- Tick lines and dashed mark lines hang from the header's axis down through every row, their labels kept inside the timeline.
- Each level of nesting steps in by a glyph and a gap; the chevron turns on the \`fast\` tween. Reduced motion drops the transitions.`,
	api: [
		{
			name: 'Waterfall',
			sdk: 'waterfall',
			props: [
				{
					name: 'columns',
					type: '{ label: string; cell: (item) => string }[]',
					description:
						'Data columns between the name and the timeline: a header and a cell text per span.',
				},
				{
					name: 'marks',
					type: '{ time: number; label: string }[]',
					description:
						'Moments drawn across every row as dashed lines, labeled in the header.',
				},
				{
					name: 'getTone',
					type: "(item) => 'danger' | 'warning' | 'success' | 'info' | undefined",
					description:
						"A span's status, filling its bar with that role's color; `undefined` keeps the neutral fill.",
				},
				{
					name: 'maxTicks',
					type: 'number',
					default: '6',
					description:
						'The most ticks the axis shows. A narrow axis shows fewer, so that no two labels overlap.',
				},
				{
					name: 'nameLabel',
					type: 'string',
					default: "'Name'",
					description: "The name column's header.",
				},
				{
					name: 'timelineLabel',
					type: 'string',
					default: "'Timeline'",
					description: "The timeline column's accessible name.",
				},
				{
					name: 'header',
					type: 'boolean',
					default: 'true',
					description: 'Whether to render the header row (names, axis, marks).',
				},
				{
					name: 'size',
					type: "'default' | 'compact'",
					description:
						'Pins the rows to one size step; omitted, they follow the size theme.',
				},
				{
					name: 'styles',
					type: 'StyleArg',
					description:
						"StyleX overrides for the waterfall, composed after Glaze's.",
				},
				{
					name: 'children',
					type: '—',
					description:
						'Withheld: Glaze renders the rows from `items`. Free-form rows use the primitive.',
				},
			],
		},
	],
}

export default page
