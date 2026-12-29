import type { DocPageData } from '../types'

import Basic from './examples/basic'
import basic from './examples/basic.tsx?code'
import Controlled from './examples/controlled'
import controlled from './examples/controlled.tsx?code'
import Hover from './examples/hover'
import hover from './examples/hover.tsx?code'
import Placement from './examples/placement'
import placement from './examples/placement.tsx?code'

const page: DocPageData = {
	intro:
		'A panel anchored to its trigger, for a short task that should not leave the page: a comment, a filter, a picker. It is non-modal: the page stays usable, and Escape, a press outside or focus leaving closes it.',
	sections: [
		{
			title: 'Basic',
			text: 'Opening moves focus into the panel and closing returns it to the trigger. `PopoverTitle` names the panel; `contentStyles` lays out its body.',
			example: { Component: Basic, code: basic },
		},
		{
			title: 'Placement',
			text: '`side` and `align` place the panel; it flips to the other side when there is no room and follows its trigger as the page scrolls.',
			example: { Component: Placement, code: placement },
		},
		{
			title: 'Open on hover',
			text: '`openOnHover` opens the panel when the pointer rests on the trigger (after `delay`), and the pointer can cross into it. Pressing the trigger still opens it, so keyboard and touch work as before.',
			example: { Component: Hover, code: hover },
		},
		{
			title: 'Controlled',
			text: '`open` and `onOpenChange(open, details)` hold the state; `details.reason` says what opened or closed it. Setting `open` from outside fires no `onOpenChange`.',
			example: { Component: Controlled, code: controlled },
		},
	],
	design: `- A raised surface 2 steps above the one it opens on, with the level-3 shadow whatever the depth, so a popover inside a dialog still reads as a popover. Menus and popovers opened inside it walk one level further.
- 12px padding, at most 320px wide (less when the viewport is narrower), 6px from its trigger by default.
- Unfolds from the side it opens on: opacity 0 → 1, scaleY 0.96 → 1 and, above or below its trigger, a 4px slide out from it on the moderate spring (0.16s, no bounce); it leaves on a 0.12s ease-out tween. Reduced motion keeps the fade.
- The body scrolls inside the panel when it outgrows the available height, and the panel keeps its corners.
- \`presentation="sheet"\`, or \`"auto"\` on a small touch screen, shows it as a sheet from the bottom edge instead, up to 85% of the screen's height.`,
	api: [
		{
			name: 'PopoverContent',
			sdk: 'popover',
			props: [
				{
					name: 'sideOffset',
					type: 'number',
					default: '6',
					description:
						"Gap between the trigger and the panel, in px (UI SDK's default is 4).",
				},
				{
					name: 'size',
					type: "'default' | 'compact'",
					description:
						'Pins the panel to one density step; omitted, it follows the size theme.',
				},
				{
					name: 'styles',
					type: 'StyleArg',
					description:
						"StyleX overrides for the panel (width, surface, radius), composed after Glaze's. Key layout on `data-presentation` when the sheet should differ.",
				},
				{
					name: 'contentStyles',
					type: 'StyleArg',
					description:
						'StyleX overrides for the padded, scrolling body inside the panel (padding, gap, layout).',
				},
				{
					name: 'children',
					type: 'JSX.Element | (state) => JSX.Element',
					description:
						"The panel's content, or a function of the content state (its `payload`).",
				},
			],
		},
	],
}

export default page
