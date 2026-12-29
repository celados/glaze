import type { DocPageData } from '../types'

import Both from './examples/both'
import both from './examples/both.tsx?code'
import Controller from './examples/controller'
import controller from './examples/controller.tsx?code'
import Horizontal from './examples/horizontal'
import horizontal from './examples/horizontal.tsx?code'
import Types from './examples/types'
import types from './examples/types.tsx?code'
import Vertical from './examples/vertical'
import vertical from './examples/vertical.tsx?code'

const page: DocPageData = {
	intro:
		"A scroll area replaces the browser's scrollbars on a region that overflows with a quiet hairline that shows only when it helps. The browser still does the scrolling, so wheel, touch, keyboard and find-in-page behave natively. Why every overflowing region in Glaze uses it, and how it looks next to native overflow: [Scrollbars](/docs/scrollbars).\n\nCompose a `ScrollAreaViewport` (the scroller) holding a `ScrollAreaContent`, then a `ScrollAreaScrollbar` per axis. Give the root a size.",
	sections: [
		{
			title: 'Vertical',
			text: 'By default the scrollbar shows while scrolling and while the pointer is over the area. A viewport that holds nothing focusable is a tab stop, so name it (`role="region"` with `aria-label`).',
			example: { Component: Vertical, code: vertical },
		},
		{
			title: 'Horizontal',
			text: '`orientation="horizontal"` on the scrollbar. With a horizontal scrollbar, the content grows as wide as it needs instead of wrapping.',
			example: { Component: Horizontal, code: horizontal },
		},
		{
			title: 'Both axes',
			text: 'Two scrollbars and a `ScrollAreaCorner` to fill the square where they meet.',
			example: { Component: Both, code: both },
		},
		{
			title: 'When scrollbars show',
			text: '`type` sets when: `hover` (the default) while scrolling or hovered, `scroll` only while scrolling, `auto` whenever the content overflows, `always` even when it does not. `scrollHideDelay` sets how long they stay after they stop being needed.',
			example: { Component: Types, code: types },
		},
		{
			title: 'Controller',
			text: 'A controller from `createScrollAreaController()` scrolls to either end and says whether the view is there. For a chat or streamed output, `stickToEnd` keeps the end in view while content grows.',
			example: { Component: Controller, code: controller },
		},
	],
	design: `- The thumb is a 4px hairline in an 8% ink overlay, so it reads on any surface in either mode. While the pointer is over its track it widens to 6px and darkens to 12%, and to 16% while dragged.
- The track fades in on the \`moderate\` duration and out on its exit tween; hidden, it lets presses through to the content under it.
- Hover reacts to a mouse only; forced colors draw the thumb in the system text color.
- Right to left, the vertical scrollbar sits on the left.
- No JavaScript runs while scrolling: every state is CSS on the scroll area's attributes.`,
	api: [
		{
			name: 'ScrollArea',
			sdk: 'scroll-area',
			description:
				"`ScrollAreaViewport`, `ScrollAreaContent` and `ScrollAreaCorner` take the same `styles` and UI SDK's props verbatim.",
			props: [
				{
					name: 'styles',
					type: 'StyleArg',
					description:
						"StyleX overrides, composed after Glaze's: a style, a theme, or a list.",
				},
			],
		},
		{
			name: 'ScrollAreaScrollbar',
			sdk: 'scroll-area',
			props: [
				{
					name: 'styles',
					type: 'StyleArg',
					description: "StyleX overrides, composed after Glaze's.",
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
