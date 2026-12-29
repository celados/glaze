import type { DocPageData } from '../types'

import Guide from './examples/guide'
import guide from './examples/guide.tsx?code'
import Handbook from './examples/handbook'
import handbook from './examples/handbook.tsx?code'
import OwnRail from './examples/own-rail'
import ownRail from './examples/own-rail.tsx?code'
import playground from './playground'

const page: DocPageData = {
	sections: [
		{ title: 'Playground', playground },
		{
			title: 'Basic',
			text: 'Hover the rail, click a section to scroll there, or scroll and watch the dark bar follow.',
			example: {
				Component: Guide,
				code: guide,
				stage: { padding: 'none', minHeight: 420 },
			},
		},
		{
			title: 'Headings',
			text: '3 bar lengths, 1 per level: `createHeadings` reads every `h2` and `h3` with an `id` off the article.',
			example: {
				Component: Handbook,
				code: handbook,
				stage: { padding: 'none', minHeight: 420 },
			},
		},
		{
			title: 'Your own rail',
			text: "The scroll spy and the headings reader are exported on their own (`@celados/glaze/primitives/toc`). `createToc` is the same scroll spy and click: the current section, read once per frame, and `navigate`, which scrolls a heading to its landing line. Draw what you like with it; the Toc's own look, motion and list stay out.",
			example: {
				Component: OwnRail,
				code: ownRail,
				stage: { padding: 'none', minHeight: 320 },
			},
		},
	],
	design: `- The bars and the labels are the same links: Tab and a screen reader reach every section while the rail is closed, and nothing mounts on hover. The current section's link carries \`aria-current="location"\`.
- Bars are 2px high and 10px apart (8px compact), 16, 12 and 6px long for levels 1 to 3, lined up on the rail's outer edge. The current bar is the foreground, the others the foreground at 25%. The rail is 16px wide and takes the pointer 8px past each side.
- A mouse rests 100ms on the rail before it opens and the list closes 150ms after it leaves, the menus' hover delays. A tap opens it at once, a press anywhere else closes it, and a pick closes it too.
- It opens around the row under the pointer, so what was pointed at is what a click hits, then is brought back inside the view with 8px to spare.
- The list is the rail, magnified: 1 shared value from 0 to 1 on \`spring.moderate\` (back on its exit tween) scales the card, rows and text together as transforms. The list is whole by 30% of the way, and the bars are gone by 40%.
- With more headings than the view holds, the rail is cut to the view less 24px a side, keeps the current bar at its middle and fades its bars over 32px at an edge with more past it. The open list is cut to the view less 8px a side and scrolls in a ScrollArea under the scroll fade, with no scrollbar.
- Open rows are 1 fluid hover scope: 28px rows (24px compact), 2px apart, muted at rest and the foreground under the highlight. The current section is semibold over a hidden copy at that weight, so its row keeps its width. Levels 2 and 3 indent 12px each (10px compact).
- The open list sits on the menus' surface, as wide as its longest label from 128px up to 280px. A longer label is cut with an ellipsis and shows whole in a Tooltip on the text side.
- The mark glides along the rail: its head runs to the current section on \`spring.fast\` and its tail closes on it over the moderate tier, so a fast scroll lights every bar it crosses. A new current section re-renders 2 rows.
- A click lands its heading at the heading's \`scroll-margin-top\` (24px without one), smoothly unless motion is reduced, and replaces the address hash without a history entry only when the window scrolls; a pane keeps the address alone. A modified click is left to the browser.
- Every distance crosses the drawn scale, so the rail opens on the right row inside a scaled stage.
- With reduced motion nothing scales or travels: the list fades in over 160ms and out over 120ms, the mark is put on its bar, and a click jumps.
- Keyboard focus on a link opens the list around it; arrows, Home and End move between links and Escape closes it. The highlight is the open row's focus indicator; closed, the focused bar takes the focus color. A link followed from the keyboard hands focus to its heading.`,
	api: [
		{
			name: 'Toc',
			description:
				'A `<nav>` named "Table of contents" (or the element `render` returns); native attributes and handlers land on it. Content is driven by `items`; `children` is withheld. Place the rail with `styles` or `style`.',
			props: [
				{
					name: 'items',
					type: 'readonly TocItem[]',
					description:
						'The sections in page order: `{ id, label, depth? }`. `createHeadings` reads them off a container.',
				},
				{
					name: 'side',
					type: "'left' | 'right'",
					default: "'left'",
					description:
						'The margin the rail sits in: bars line up on that edge and the list opens toward the text. Labels stay left-aligned.',
				},
				{
					name: 'activeId',
					type: 'string | null',
					description:
						'The current section when the app tracks it itself; `null` for none. Omitted, the Toc follows the scroll.',
				},
				{
					name: 'onActiveChange',
					type: '(id: string | null) => void',
					description:
						'Called when the current section changes: the scroll reached another one, or a link was followed.',
				},
				{
					name: 'size',
					type: 'SizeName',
					description:
						'Pins one density step; omitted, follows the size theme.',
				},
				{
					name: 'styles',
					type: 'StyleArg',
					description:
						"StyleX overrides on the host, composed after Glaze's: place the rail here.",
				},
				{
					name: 'render',
					type: '(props: JSX.HTMLAttributes<HTMLElement>) => JSX.Element',
					description:
						"Swaps the `<nav>` host, keeping Glaze's attributes and children.",
				},
			],
		},
		{
			name: 'createHeadings(container, options?)',
			description:
				'The headings inside `container` as items, kept in step with its content: a heading typed, renamed or removed is a bar added, relabelled or removed. Only headings with an id and some text, and the first of a repeated id. Empty on the server.',
			props: [
				{
					name: 'container',
					type: '() => HTMLElement | null | undefined',
					description: 'The element to read, as an accessor (a ref signal).',
				},
				{
					name: 'selector',
					type: '() => string',
					default: "'h2, h3'",
					description: 'The headings to list.',
				},
			],
		},
		{
			name: 'createToc(options)',
			description:
				'`@celados/glaze/primitives/toc`: the scroll spy and the click, returning `{ activeId, isActive, navigate, scroller }`. The view is found, not passed: the nearest element around the headings that scrolls, or the window. SSR-safe: the first section is current on the server.',
			props: [
				{
					name: 'ids',
					type: '() => readonly string[]',
					description: 'The heading ids, in page order.',
				},
				{
					name: 'activeId',
					type: '() => string | null | undefined',
					description:
						'A controlled current section; `undefined` follows the scroll.',
				},
				{
					name: 'onActiveChange',
					type: '(id: string | null) => void',
					description: 'Called when the current section changes.',
				},
			],
		},
	],
}

export default page
