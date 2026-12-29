import type { DocPageData } from '../types'

import Both from './examples/both'
import both from './examples/both.tsx?code'
import Fade from './examples/fade'
import fade from './examples/fade.tsx?code'
import Horizontal from './examples/horizontal'
import horizontal from './examples/horizontal.tsx?code'
import Problem from './examples/problem'
import problem from './examples/problem.tsx?code'

const page: DocPageData = {
	sections: [
		{
			title: 'The problem',
			text: `macOS hides the scrollbar until you start scrolling, so a clipped list gives
no sign it has more below. And the moment it does appear, it's the grey OS
default sitting on top of your design. You either get no affordance or the
wrong one.`,
			example: {
				Component: Problem,
				code: problem,
				stage: { padding: 'responsive' },
			},
		},
		{
			title: 'The scrollbar',
			text: `The thumb rests narrow and low-contrast, then widens and darkens under the
pointer, so it stays quiet until you reach for it. Its corners follow the shape
theme.

\`ScrollArea\` (\`@celados/glaze/scroll-area\`) is UI SDK's scroll area with
Glaze's look. The browser always does the scrolling, so the wheel, touch
momentum, the keyboard and find-in-page work as usual; UI SDK hides the native
bar, sizes and moves the thumb, and says when a scrollbar should show (on hover
by default, \`type\` changes it). Everything Glaze adds is CSS on UI SDK's
attributes: no JavaScript runs while scrolling.

Every region of an interface that can overflow is a \`ScrollArea\`; a page-level
scroll stays the browser's own. Do not restyle \`::-webkit-scrollbar\`.`,
		},
		{
			title: 'The fade',
			text: `The baseline edge treatment is shadcn's
[scroll-fade](https://ui.shadcn.com/docs/utils/scroll-fade). A mask dissolves
the content toward the edges that have more to scroll, and a scroll-driven
animation keeps the true start and end crisp. Set \`fade\` on the viewport
(\`vertical\`, or \`horizontal\` for a row) and it rides under the scrollbar, no
JavaScript. Glaze's Menu, Select and Combobox lists wear it.`,
			example: {
				Component: Fade,
				code: fade,
				stage: { padding: 'responsive' },
			},
		},
		{
			title: 'Horizontal',
			text: `A row wider than its container, the twelve months. With a horizontal scrollbar the content
grows as wide as it needs; without one it takes the viewport's width and wraps.`,
			example: {
				Component: Horizontal,
				code: horizontal,
				stage: { padding: 'none', minHeight: 0 },
			},
		},
		{
			title: 'Double overflow',
			text: `A table taller and wider than its box: one scrollbar per axis, and
\`ScrollAreaCorner\` where they meet.`,
			example: { Component: Both, code: both, stage: { padding: 'none' } },
		},
	],
	design: `- The thumb rests 4px wide at an 8% tint of the theme's ink (black in light, white in dark), widens to 6px and darkens to 12% while the pointer is over its track, and to 16% while dragged. Hover applies to mouse pointers only.
- The track is a 10px hit target along the edge; the thumb sits centered in it and 4px in from its ends.
- The track fades in on the moderate tier's 160ms and out on its 120ms exit: exits are faster. Hidden, it lets presses through to the content.
- The viewport takes keyboard focus to scroll when it holds nothing focusable; its focus ring is drawn 2px inside its edge, because the root clips.
- Right to left, the vertical scrollbar sits on the left.
- Forced colors draw the thumb in \`CanvasText\`.`,
	api: [
		{
			name: 'ScrollArea',
			sdk: 'scroll-area',
			description:
				'The frame: give it a size. Compose a viewport and scrollbars in it.',
			props: [
				{
					name: 'styles',
					type: 'StyleArg',
					description:
						"StyleX overrides for the root, composed after Glaze's: the size goes here.",
				},
			],
		},
		{
			name: 'ScrollAreaViewport',
			sdk: 'scroll-area',
			description:
				'The real scroller. `role="region"` with a name makes it a landmark.',
			props: [
				{
					name: 'fade',
					type: "'vertical' | 'horizontal'",
					description:
						'Fades the content toward the edges with more to scroll; the true start and end stay crisp. Browsers without scroll-driven animations show no fade.',
				},
				{
					name: 'styles',
					type: 'StyleArg',
					description: "Composed after Glaze's.",
				},
			],
		},
		{
			name: 'ScrollAreaContent',
			sdk: 'scroll-area',
			description: 'What scrolls.',
			props: [
				{
					name: 'styles',
					type: 'StyleArg',
					description: "Composed after Glaze's.",
				},
			],
		},
		{
			name: 'ScrollAreaScrollbar',
			sdk: 'scroll-area',
			description:
				'The track and thumb of one axis (`orientation`, vertical by default).',
			props: [
				{
					name: 'children',
					type: '—',
					description: 'Withheld: Glaze renders the thumb.',
				},
				{
					name: 'styles',
					type: 'StyleArg',
					description: "Composed after Glaze's.",
				},
			],
		},
		{
			name: 'ScrollAreaCorner',
			sdk: 'scroll-area',
			description: 'The square where two scrollbars meet.',
			props: [
				{
					name: 'styles',
					type: 'StyleArg',
					description: "Composed after Glaze's.",
				},
			],
		},
	],
}

export default page
