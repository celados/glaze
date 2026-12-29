import type { DocPageData } from '../types'

import Basic from './examples/basic'
import basic from './examples/basic.tsx?code'
import Shared from './examples/shared'
import shared from './examples/shared.tsx?code'

const page: DocPageData = {
	intro:
		'A preview of where a link goes, for someone who rests on it: a profile, a page summary, a commit. The trigger is a real link, so pressing it still navigates; the card is a bonus for pointer and keyboard users, never the only way to the information.',
	sections: [
		{
			title: 'Basic',
			text: 'Rest the pointer on the link or focus it with the keyboard: the card opens after `delay` (600ms) and stays while the pointer crosses into it, so its links can be used. It closes `closeDelay` (300ms) after the pointer leaves both.',
			example: { Component: Basic, code: basic },
		},
		{
			title: 'One card, many links',
			text: '`createHoverCardController()` shares one card between links anywhere on the page; each trigger passes a `payload` and the card renders from it.',
			example: { Component: Shared, code: shared },
		},
	],
	design: `- The same raised panel as Popover: 2 surface steps above where it opens, the level-3 shadow, 12px padding, at most 320px wide and never wider than the room beside the link. A preview taller than the room scrolls inside the card in ScrollArea.
- 6px from the link by default.
- Unfolds from the link on the moderate spring (0.16s, no bounce): a fade, scaleY 0.96 → 1 and, above or below the link, a 4px slide out from it; it leaves on a 0.12s ease-out tween. Reduced motion keeps the fade.`,
	api: [
		{
			name: 'HoverCardContent',
			sdk: 'hover-card',
			props: [
				{
					name: 'sideOffset',
					type: 'number',
					default: '6',
					description: 'Gap between the link and the card, in px.',
				},
				{
					name: 'size',
					type: "'default' | 'compact'",
					description:
						'Pins the card to one density step; omitted, it follows the size theme.',
				},
				{
					name: 'contentStyles',
					type: 'StyleArg',
					description:
						"StyleX overrides for the padded body that scrolls inside the card (padding, gap, layout), composed after Glaze's.",
				},
				{
					name: 'styles',
					type: 'StyleArg',
					description:
						"StyleX overrides for the card itself (width, surface, radius), composed after Glaze's.",
				},
				{
					name: 'children',
					type: 'JSX.Element | (state) => JSX.Element',
					description:
						"The card's content, or a function of the content state (its `payload`).",
				},
			],
		},
	],
}

export default page
