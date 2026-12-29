import type { DocPageData } from '../types'

import Basic from './examples/basic'
import basic from './examples/basic.tsx?code'
import Collapsible from './examples/collapsible'
import collapsible from './examples/collapsible.tsx?code'
import Controlled from './examples/controlled'
import controlled from './examples/controlled.tsx?code'
import Disabled from './examples/disabled'
import disabled from './examples/disabled.tsx?code'
import Nested from './examples/nested'
import nested from './examples/nested.tsx?code'
import Vertical from './examples/vertical'
import vertical from './examples/vertical.tsx?code'

const page: DocPageData = {
	intro: `Panels people size themselves, like a file list beside an editor: drag the
handle between them, or focus it and use the arrow keys. A \`Resizable\` lays
its panels out in a row and fills its container's width, so give it a height.
Each panel's size is a percentage of the space the panels share; a panel
without \`defaultSize\` takes what is left. Put a \`ResizableHandle\` between two
panels and name it with \`aria-label\`.`,
	sections: [
		{
			title: 'Basic',
			text: 'The handle is a hairline with a grip on it. Its hit area is wider than the line: at least 10px, 24px on touch.',
			example: {
				Component: Basic,
				code: basic,
				caption: 'Drag the handle, or focus it and use the arrow keys.',
			},
		},
		{
			title: 'Vertical',
			text: '`orientation="vertical"` stacks the panels; ArrowUp and ArrowDown move the handle, and the grip turns to lie along the line.',
			example: { Component: Vertical, code: vertical },
		},
		{
			title: 'Nested',
			text: 'A group sits inside a panel like any content: an editor above a terminal, beside the files.',
			example: {
				Component: Nested,
				code: nested,
				caption:
					'Drag the handle beside Files, then the one between page.tsx and Terminal.',
			},
		},
		{
			title: 'Collapsible',
			text: '`collapsible` lets a panel close below its `minSize` to `collapsedSize` (0 by default): drag past halfway, or press Enter or double-click its handle. Enter again restores the size it had. Sizes take `px` and `rem` as well as percentages.',
			example: {
				Component: Collapsible,
				code: collapsible,
				caption:
					'Drag the sidebar closed to leave only its icons, or focus the handle and press Enter.',
			},
		},
		{
			title: 'Controlled',
			text: '`layout` and `onLayoutChange` hold the sizes: one percentage per panel, in order, adding up to 100. Give panels an `id`; `autoSaveId` saves the layout between visits instead.',
			example: { Component: Controlled, code: controlled },
		},
		{
			title: 'Disabled',
			text: 'A disabled handle stays where it is: a fainter line and grip, no resize cursor, out of the tab order. `disabled` on the group fixes every handle.',
			example: {
				Component: Disabled,
				code: disabled,
				caption:
					'The handle after Pinned stays fixed. Check Lock layout to fix the other one too.',
			},
		},
	],
	design: `- The handle is a 1px line in the border color with a 6×26 pill grip centered on it (26×6 across a vertical group): a hairline outline in the muted text color over the card fill.
- Hover, drag and keyboard focus turn the line and the grip's outline to the accent together; focus adds the 2px focus ring.
- Disabled drops the line to half the border's ink and the grip's outline to the border color, never the accent, with the default cursor.
- In forced colors the line and grip draw in GrayText on Canvas, and the focus ring in Highlight.
- Panels clip nothing themselves and shrink to zero: give a panel \`overflow: hidden\`, or a ScrollArea when its content scrolls.`,
	api: [
		{
			name: 'Resizable',
			sdk: 'resizable',
			props: [
				{
					name: 'styles',
					type: 'StyleArg',
					description:
						"StyleX overrides for the group, composed after Glaze's (give it a height here).",
				},
			],
		},
		{
			name: 'ResizablePanel',
			sdk: 'resizable',
			props: [
				{
					name: 'styles',
					type: 'StyleArg',
					description:
						"StyleX overrides for the panel, composed after Glaze's.",
				},
			],
		},
		{
			name: 'ResizableHandle',
			sdk: 'resizable',
			props: [
				{
					name: 'styles',
					type: 'StyleArg',
					description:
						"StyleX overrides for the handle's line, composed after Glaze's.",
				},
				{
					name: 'children',
					type: '—',
					description:
						'Withheld: Glaze renders the grip. For a handle of your own, use the primitive with `resizableStyle()`.',
				},
			],
		},
		{
			name: 'resizableStyle()',
			description:
				"`@celados/glaze/stylex/resizable`: Glaze's look as part functions (`root`, `panel`, `handle`, `grip`) for UI SDK's parts (`@ui-sdk/solid/resizable`). Put an element spread with `grip()` inside the handle. `createResizableController` and `resizableStorageKey` are re-exported from `@celados/glaze/resizable`.",
			props: [],
		},
	],
}

export default page
