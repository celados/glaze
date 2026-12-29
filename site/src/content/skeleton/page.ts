import type { DocPageData } from '../types'

import Card from './examples/card'
import card from './examples/card.tsx?code'
import Shapes from './examples/shapes'
import shapes from './examples/shapes.tsx?code'
import Swap from './examples/swap'
import swap from './examples/swap.tsx?code'

const page: DocPageData = {
	intro:
		'A loading placeholder shaped like the content it stands for. Skeleton is a style function, not a component: spread `skeleton()` on your own element and size it with your own StyleX styles, which compose after the recipe and win.',
	sections: [
		{
			title: 'Basic',
			text: 'A card loading: an avatar, a title and a meta line, media, two lines of text. Hide placeholders from assistive tech (`aria-hidden`) and mark the region that is loading `aria-busy="true"`.',
			example: { Component: Card, code: card },
		},
		{
			title: 'Shapes',
			text: '`block` (the default) for a card, a thumbnail or an icon; `line`, a pill, for a line of text; `circle`, as wide as it is tall, for an avatar.',
			example: { Component: Shapes, code: shapes },
		},
		{
			title: 'Swap in the content',
			text: 'Render the placeholder until the data is there, at the size of what replaces it, so nothing moves when it arrives. A placeholder inside one that already pulses takes `still: true`.',
			example: { Component: Swap, code: swap },
		},
	],
	design: `- The hover fill, pulsing to half opacity every 2s on an ease-in-out curve; under reduced motion it holds still.
- A block takes the small radius, a line is a pill, a circle is round with a 1:1 aspect ratio.
- It has no size of its own: the placeholder is only as good as its match to the real content's size.
- It carries \`data-slot="skeleton"\` (and \`data-still\`), the hooks \`@celados/glaze/reveal.css\` uses to fade a skeleton in and stop its pulse once it is swapped out.`,
	api: [
		{
			name: 'skeleton(options?, ...styles)',
			description:
				'Returns spreadable attributes (`class`, `style`, `data-slot`). Extra StyleX styles compose after the recipe and win conflicts. `skeletonStyleList(options, extra)` returns the ordered StyleX styles, to compose this look with another on one element.',
			props: [
				{
					name: 'shape',
					type: "'block' | 'line' | 'circle'",
					default: "'block'",
					description:
						'A rectangle at the small radius, a pill, or a circle as wide as it is tall.',
				},
				{
					name: 'still',
					type: 'boolean',
					default: 'false',
					description:
						'Draw it without the pulse (a placeholder inside one that already pulses).',
				},
			],
		},
	],
}

export default page
