import type { DocPageData } from '../types'

import { BKLIT } from '../charts/api'
import Basic from './examples/basic'
import basic from './examples/basic.tsx?code'
import Controlled from './examples/controlled'
import controlled from './examples/controlled.tsx?code'

const page: DocPageData = {
	intro: BKLIT,
	sections: [
		{
			title: 'Basic',
			text: 'A tree of `{ name, value?, children? }`: leaves carry values, parents sum their children, and each level is a ring. Click a branch to zoom into it; with `center`, click the hub (or press Enter on it) to zoom back out. `labels` names the segments and `hint` shows the hovered path below the chart.',
			example: { Component: Basic, code: basic },
		},
		{
			title: 'Controlled focus',
			text: '`focusId` and `onFocusChange` hold the zoom. A node\'s id is its path of names from the root joined with `" / "`, so siblings need unique names.',
			example: { Component: Controlled, code: controlled },
		},
	],
	design: `- The rings sweep in from the centre outward, then the labels fade in.
- Hover grows a segment outward by 8px (\`hoverPop\`); the chart keeps that much padding inside \`size\`.
- Each top-level branch takes one of \`--chart-1\` to \`--chart-5\`, and its descendants share it.
- Zoom animates the focused branch out to the full circle.`,
	api: [
		{
			name: 'SunburstChart',
			props: [
				{
					name: 'data',
					type: 'SunburstNode',
					description:
						'`{ name, value?, color?, fill?, children? }`, recursively.',
				},
				{
					name: 'size',
					type: 'number',
					default: '520',
					description: 'Diameter in px; shrinks to fit narrower containers.',
				},
				{
					name: 'focusId, onFocusChange',
					type: 'string, (id) => void',
					description: "Controlled drill-down: the focused node's path id.",
				},
				{
					name: 'center, labels, hint, breadcrumb',
					type: 'boolean | object',
					description:
						'The zoom-out hub, segment names, the hint line, a breadcrumb slot.',
				},
				{
					name: 'hoveredIndex, onHoverChange',
					type: 'number | null, (index) => void',
					description: 'Controlled hover by arc index (from `buildArcs`).',
				},
				{
					name: 'segments',
					type: 'readonly SunburstSegmentProps[]',
					description: 'Per-arc color, fill or opacity overrides.',
				},
				{
					name: 'hoverPop, padding, enterStaggerScale, playKey',
					type: 'number',
					description:
						'Hover growth (8), inset, entrance pacing, and a key that replays the entrance.',
				},
			],
		},
	],
}

export default page
