import type { DocPageData } from '../types'

import Basic from './examples/basic'
import basic from './examples/basic.tsx?code'
import Color from './examples/color'
import color from './examples/color.tsx?code'
import Disabled from './examples/disabled'
import disabled from './examples/disabled.tsx?code'

const page: DocPageData = {
	sections: [
		{
			title: 'Basic',
			text: '`checked` and `onCheckedChange` hold the state. The whole labeled row toggles, and the thumb can be dragged across the track.',
			example: { Component: Basic, code: basic },
		},
		{
			title: 'Disabled',
			example: { Component: Disabled, code: disabled },
		},
		{
			title: 'Color',
			text: "The track follows the region's brand; `color` picks a status, `gray`, or an imported brand bundle.",
			example: { Component: Color, code: color },
		},
	],
	design: `- The thumb is draggable, not just clickable: a 2px dead zone tells a drag from a click, the thumb follows the pointer clamped to the track, and a release past the middle toggles; otherwise it springs back. A drag never toggles twice.
- Hover stretches the thumb into a pill (+2px wide); press stretches it further (+4px) and squashes it (−4px tall). Compact keeps the +2px hover and softens the press to +3/−3, so the compact switch keeps the same feel.
- When checked, the extra width grows inward, so the thumb's outer edge stays pinned to the end of the track.
- Every thumb movement rides the \`moderate\` spring (0.16s, critically damped); a switch rendered checked never animates on load.
- Geometry per size step: a 34×20 track with a 16px thumb by default, 28×16 with 12px compact, a constant 2px inset.
- Hover applies to mouse pointers only, so touch never leaves the thumb stretched.
- The label moves from muted to foreground when on, and is trimmed to its letterforms so it centers on the taller track without changing the layout.`,
	api: [
		{
			name: 'Switch',
			sdk: 'switch',
			props: [
				{
					name: 'label',
					type: 'string',
					description:
						'Visible label. The switch and the label sit in one `<label>` row, and the whole row toggles. Omit it for a bare track named by `aria-label` or an outside label.',
				},
				{
					name: 'size',
					type: "'default' | 'compact'",
					description:
						'Pins this switch to one size step; omitted, it follows the size theme.',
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
					name: 'styles',
					type: 'StyleArg',
					description:
						"StyleX overrides for the track, composed after Glaze's.",
				},
				{
					name: 'children',
					type: '—',
					description: 'Withheld: Glaze renders the thumb.',
				},
			],
		},
	],
}

export default page
