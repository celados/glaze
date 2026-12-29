import type { DocPageData } from '../types'

import Controlled from './examples/controlled'
import controlled from './examples/controlled.tsx?code'
import Multiple from './examples/multiple'
import multiple from './examples/multiple.tsx?code'
import RowHighlight from './examples/row-highlight'
import rowHighlight from './examples/row-highlight.tsx?code'
import Single from './examples/single'
import single from './examples/single.tsx?code'
import Standalone from './examples/standalone'
import standalone from './examples/standalone.tsx?code'
import playground from './playground'

const page: DocPageData = {
	intro:
		'Collapsible sections with animated expand and collapse. Each item is a heading with its trigger, and the panel it opens; `value` on the root is always an array of open items.',
	sections: [
		{ title: 'Playground', playground },
		{
			title: 'Standalone',
			text: 'A single collapsible item with its own hover state.',
			example: { Component: Standalone, code: standalone },
		},
		{
			title: 'Single Expand',
			text: 'Multiple items with fluid hover — only one can be expanded at a time. Pressing the open one closes it.',
			example: { Component: Single, code: single },
		},
		{
			title: 'Multi Expand',
			text: 'Multiple items with fluid hover — several can be expanded at once (`multiple`).',
			example: { Component: Multiple, code: multiple },
		},
		{
			title: 'Row highlight',
			text: 'With `highlight="trigger"` an expanded item holds no tint — the fill scopes to the row and waits for hover. Suits dense panels, where a block per open item reads as a second layer.',
			example: { Component: RowHighlight, code: rowHighlight },
		},
		{
			title: 'Controlled',
			text: '`value` and `onValueChange(value, details)` hold the open items.',
			example: { Component: Controlled, code: controlled },
		},
	],
	design: `- The trigger label renders twice in a stacked grid: an invisible semibold copy reserves the width, so the visible label moves from regular to semibold on open with zero layout shift.
- The label is muted at rest and turns to the foreground when its row is open, hovered or focused.
- The chevron points to the line's end when collapsed and turns 90° toward the panel on the fast spring (0.08s); its stroke steps 1.5 → 2 when the row is open, hovered or focused. An item that renders open turns its chevron once as it mounts.
- The panel's height runs to its measured pixel height, never \`auto\`: the fast spring opening and the 0.06s exit tween closing, because a close is a decision already made. Opacity runs ahead of the height (60ms in, 40ms out) so the body dissolves rather than being sliced by the clip edge.
- Reduced motion lands the height at once and keeps only the fade.
- \`highlight="item"\` (default) tints the whole open row and panel as one block in the accent tint, fading on the moderate exit time; \`highlight="trigger"\` scopes the fill to the row on hover only.
- Hover fills a row only for a mouse, never a touch. The keyboard focus ring is each trigger's own outline, on \`:focus-visible\` only.
- Closed panels stay out of the accessibility tree once their exit finishes, and find in page can open them (\`hiddenUntilFound\`).`,
	api: [
		{
			name: 'Accordion',
			sdk: 'accordion',
			props: [
				{
					name: 'highlight',
					type: "'item' | 'trigger'",
					default: "'item'",
					description:
						'What an open item tints: `item` holds a block across the row and its panel; `trigger` tints the open row while it is hovered.',
				},
				{
					name: 'size',
					type: "'default' | 'compact'",
					description:
						'Pins the rows to one density step; omitted, they follow the size theme.',
				},
				{
					name: 'styles',
					type: 'StyleArg',
					description: "StyleX overrides for the root, composed after Glaze's.",
				},
			],
		},
		{
			name: 'AccordionTrigger',
			sdk: 'accordion',
			props: [
				{
					name: 'label',
					type: 'string',
					description:
						"The row's text; it names the trigger and labels the panel.",
				},
				{
					name: 'icon',
					type: 'IconComponent',
					description:
						"The turning glyph. It points to the line's end and turns toward the panel when the item opens. Defaults to a chevron.",
				},
				{
					name: 'children',
					type: '—',
					description:
						"Withheld: the row's structure is Glaze's. Free-form content uses `@ui-sdk/solid/accordion` directly.",
				},
			],
		},
	],
}

export default page
