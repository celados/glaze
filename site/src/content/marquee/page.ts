import type { DocPageData } from '../types'

import Badges from './examples/badges'
import badges from './examples/badges.tsx?code'
import Basic from './examples/basic'
import basic from './examples/basic.tsx?code'
import Vertical from './examples/vertical'
import vertical from './examples/vertical.tsx?code'

const page: DocPageData = {
	intro:
		'Content that scrolls past in a loop: customer logos, a ticker. The root clips it with faded edges; the track holds the items and one copy of them and moves by exactly one copy, so the loop has no seam. It is a `region`: name it with `aria-label`.',
	sections: [
		{
			title: 'Basic',
			text: 'Hover it, or Tab to the link inside, and it pauses. The copy is inert and hidden from assistive technology, so each item is read and reached once.',
			example: { Component: Basic, code: basic },
		},
		{
			title: 'Duration and direction',
			text: '`duration` is one loop in seconds; `reverse` runs it backward. Any element can be an item.',
			example: { Component: Badges, code: badges },
		},
		{
			title: 'Vertical',
			text: '`vertical` scrolls a column upward; give the frame a height.',
			example: { Component: Vertical, code: vertical },
		},
	],
	design: `- The loop is a CSS animation over the content and one copy of it; no JavaScript runs per frame.
- Without \`duration\`, one loop takes ten loop periods of the motion tempo (20s at the default), so a slower review tempo slows it with every other loop.
- Items and the two copies sit four control gaps apart (32px at the default density).
- The edges fade into the background through a mask on the root; under forced colors the mask is dropped.
- Hovering with a fine pointer, or focusing anything inside, pauses it; \`pauseOnHover={false}\` keeps it going.
- Reduced motion holds the track still at the start. Right to left, it scrolls the other way.`,
	api: [
		{
			name: 'Marquee',
			description:
				'The root `<div role="region">`; native attributes land on it. `children` are the items, rendered twice.',
			props: [
				{
					name: 'duration',
					type: 'number',
					description:
						"One loop (one copy's travel) in seconds; omitted, ten loop periods.",
				},
				{
					name: 'reverse',
					type: 'boolean',
					default: 'false',
					description: 'Runs the loop backward.',
				},
				{
					name: 'vertical',
					type: 'boolean',
					default: 'false',
					description: 'Scrolls a column upward.',
				},
				{
					name: 'paused',
					type: 'boolean',
					default: 'false',
					description: 'Holds the loop still.',
				},
				{
					name: 'pauseOnHover',
					type: 'boolean',
					default: 'true',
					description:
						'Pause under the pointer and focus; `false` keeps it running.',
				},
				{
					name: 'styles',
					type: 'StyleArg',
					description:
						"StyleX overrides for the root (the clip), composed after Glaze's.",
				},
			],
		},
		{
			name: 'marquee(options)',
			description:
				"`@celados/glaze/stylex/marquee`: the same options as part functions `root()`, `track()` and `content()` for your own elements. The track must be the root's child, holding exactly two equal copies, the second `aria-hidden` and `inert`.",
			props: [],
		},
	],
}

export default page
