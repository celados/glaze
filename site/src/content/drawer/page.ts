import type { DocPageData } from '../types'

import ActionSheet from './examples/action-sheet'
import actionSheet from './examples/action-sheet.tsx?code'
import Basic from './examples/basic'
import basic from './examples/basic.tsx?code'
import Sides from './examples/sides'
import sides from './examples/sides.tsx?code'
import SnapPoints from './examples/snap-points'
import snapPoints from './examples/snap-points.tsx?code'

const page: DocPageData = {
	intro:
		"A sheet that slides in from an edge of the screen. It has a [Dialog](/docs/dialog)'s focus, modality and dismissal, and adds dragging: pull it away to close it, fling it, or move it between snap points.",
	sections: [
		{
			title: 'Basic',
			text: 'A bottom sheet with its handle. Drag it down or press outside to close it.',
			example: { Component: Basic, code: basic },
		},
		{
			title: 'Sides',
			text: '`side` picks the edge: `bottom` (the default), `top`, `left`, `right`, or `start` / `end`, which follow the writing direction. The edge facing the page is rounded.',
			example: { Component: Sides, code: sides },
		},
		{
			title: 'Snap points',
			text: '`snapPoints` are the heights the sheet can rest at: fractions of the viewport, pixels, or `"content"`. Pressing the handle steps to the next one; the arrow keys, Home and End move between them. The sheet\'s own height is the limit, so give it one when the largest point should nearly fill the screen.',
			example: { Component: SnapPoints, code: snapPoints },
		},
		{
			title: 'Action sheet',
			text: '`createDrawerController()` opens a drawer from code: `await sheet.open()` resolves with the `value` of the close part that was pressed.',
			example: { Component: ActionSheet, code: actionSheet },
		},
	],
	design: `- A raised surface 4 steps above the one it opens on, so menus and popovers inside it land above it.
- The edge away from the screen's is rounded (24px, 32px in the rounded shape); the edges against the screen stay square.
- A bottom or top sheet spans the width and stops 48px short of the visible viewport's height; a side sheet is the full height and 400px wide, never closer than 48px to the opposite edge.
- 24px padding with a 16px gap between children; a bottom sheet tucks its handle in with 8px at the top and keeps the safe area clear at the bottom.
- The handle is a 36×4 pill in a 48×24 press target that shows a focus ring for the keyboard.
- UI SDK owns the movement: the drag, the fling and its spring, the backdrop dimming with the sheet's travel, and reduced motion. Long content goes in a Glaze \`ScrollArea\` with \`flex: 1 1 auto; min-height: 0\`, which scrolls before the sheet drags.`,
	api: [
		{
			name: 'DrawerContent',
			sdk: 'drawer',
			props: [
				{
					name: 'size',
					type: "'default' | 'compact'",
					description:
						'Pins the sheet to one density step; omitted, it follows the size theme.',
				},
				{
					name: 'styles',
					type: 'StyleArg',
					description:
						"StyleX overrides for the sheet (its size, surface, corners), composed after Glaze's. Leave its `translate` to UI SDK.",
				},
				{
					name: 'children',
					type: 'JSX.Element | (state) => JSX.Element',
					description:
						"The sheet's content, or a function of the content state.",
				},
			],
		},
		{
			name: 'DrawerHandle',
			sdk: 'drawer',
			description: 'The grip. Give it an `aria-label` ("Resize").',
			props: [
				{
					name: 'styles',
					type: 'StyleArg',
					description:
						"StyleX overrides for the handle, composed after Glaze's.",
				},
				{
					name: 'children',
					type: '—',
					description: 'Withheld: Glaze draws the grip.',
				},
			],
		},
		{
			name: 'DrawerBackdrop',
			sdk: 'drawer',
			description:
				"The scrim behind a modal drawer. UI SDK sets its opacity from the sheet's travel; Glaze gives it its color.",
			props: [
				{
					name: 'styles',
					type: 'StyleArg',
					description:
						"StyleX overrides for the scrim, composed after Glaze's.",
				},
			],
		},
	],
}

export default page
