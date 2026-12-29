import type { DocPageData } from '../types'

import Landing from './examples/landing'
import landing from './examples/landing.tsx?code'
import Product from './examples/product'
import product from './examples/product.tsx?code'

const page: DocPageData = {
	intro: `\`@celados/glaze/reveal.css\` is plain CSS with FF's class names: import it
once beside the reset. Nothing to load, nothing to hydrate, nothing hidden on
the server, and no StyleX plugin needed.

\`\`\`ts
import '@celados/glaze/reveal.css'
\`\`\``,
	sections: [
		{
			title: 'Landing',
			text: `2 modes, default and subtle, for a page read once: each section arrives as
the reader reaches it, so the page tells its story in order. Add
\`reveal-landing\` or \`reveal-landing-subtle\` to its container.`,
			example: {
				Component: Landing,
				code: landing,
				stage: { padding: 'none' },
				hideHeader: true,
			},
		},
		{
			title: 'Product',
			text: `2 modes, default and subtle, for the app people come back to: the screen
settles in once and nothing moves on scroll, so the 10th visit stays as calm as
the first. Add \`reveal-product\` or \`reveal-product-subtle\` to its main column.

Slow data shows a \`skeleton()\` placeholder (\`@celados/glaze/stylex/skeleton\`)
in the loading fill, \`colors.hover\`. Wrap it and the real block in
\`reveal-swap\`, and add \`reveal-items\` to both for rows one by one.`,
			example: {
				Component: Product,
				code: product,
				stage: { padding: 'none' },
				hideHeader: true,
			},
		},
		{
			title: 'Set it up',
			text: `- Put everything on screen at first paint in the hero, product shot included: a later section that starts on screen sits half revealed, waiting for a scroll.
- Keep the header, sidebar and footer outside the container, so they never move. A revealed section keeps a \`transform\`, which would pin a \`position: fixed\` element inside it to the section.
- In a grid, add \`reveal-scroll\` to each card, and again inside it so its content follows: the card arrives, then its content.
- Clip with \`overflow: clip\`, not \`hidden\`, around anything that reveals on scroll: \`hidden\` makes a scroll container, and a view timeline binds to the nearest one even if it never scrolls.
- Build a skeleton the size of the real block, so nothing shifts at the swap.`,
		},
		{
			title: 'Built in',
			text: `- Landing steps ride the \`slow\` spring, product steps the \`moderate\` one, and scroll steps follow the scroll.
- Cards already on screen at load play right after the hero.
- Browsers without scroll timelines show every section in place; the load steps play everywhere.
- Reduced motion keeps the fades and stops the rise, the scale, the scroll motion and the pulse.`,
		},
	],
	design: `- \`reveal-landing\`: the hero's children rise 12px and scale in from 0.94 on first paint, 0.1s apart for 4 steps (the 5th onward arrives with the 4th). Every later child does the same with the scroll on a view() timeline, from when its top edge is 12px inside the viewport to 120px, so nothing starts moving at the very edge. Leaving at the top mirrors it: fade out, lift 12px, scale to 0.94, from 120px to 12px.
- \`reveal-landing-subtle\`: 8px and 0.98, 0.06s steps, 8px to 60px of scroll.
- \`reveal-product\`: every child fades in on first paint, 0.06s apart, with no rise; \`-subtle\` steps 0.04s. An app's layout should feel like it was already there.
- A \`reveal-scroll\` nested in another follows it half a range later on the way in and leaves half a range sooner. Every scroll section also plays a load step after the hero, so one already on screen arrives with the page; off screen, the step plays unseen.
- \`reveal-items\` keeps the block still and brings its children in one by one, a step apart, for 8 steps. Inside a preset it takes the preset's travel and step; outside one it fades like the product, 0.06s apart.
- Skeletons in a preset, a \`reveal-items\` block or a \`reveal-swap\` wait 160ms, then fade in over 250ms before the pulse starts: data that lands within 160ms never shows a skeleton. A swapped-out skeleton pauses where it is and fades out from there.
- No new token: the springs are the motion tiers written as CSS \`linear()\` in \`--reveal-motion\`, and only the \`from\` keyframe is set, so each block lands on its own styles.`,
	api: [
		{
			name: 'Presets',
			description: 'Classes for a container, from `@celados/glaze/reveal.css`.',
			props: [
				{
					name: '.reveal-landing',
					type: 'class',
					description:
						'A page read once. The hero plays on load, later sections rise on scroll and leave at the top: 12px rise, 0.94 scale, 0.1s steps on `slow`, 12px to 120px of scroll.',
				},
				{
					name: '.reveal-landing-subtle',
					type: 'class',
					description:
						'8px rise, 0.98 scale, 0.06s steps, 8px to 60px of scroll.',
				},
				{
					name: '.reveal-product',
					type: 'class',
					description:
						'The app. Every block fades in on load, 0.06s apart on `moderate`. Nothing moves on scroll.',
				},
				{
					name: '.reveal-product-subtle',
					type: 'class',
					description: '0.04s steps.',
				},
				{
					name: '.reveal-scroll',
					type: 'class',
					description:
						'Inside a landing preset, makes a deeper element a scroll section of its own, like each card of a grid. Nested in another, it follows half a range later.',
				},
			],
		},
		{
			name: 'Loading',
			props: [
				{
					name: '.reveal-swap',
					type: 'class',
					description:
						'Stacks a skeleton and its real block in one cell. Add the block when the data lands and one crossfades into the other.',
				},
				{
					name: '.reveal-items',
					type: 'class',
					description:
						'Children arrive one by one, 8 steps at most. Works inside a preset or beside it.',
				},
				{
					name: 'skeleton(options, ...styles)',
					type: '{ class, style, data-slot }',
					description:
						"`@celados/glaze/stylex/skeleton`. The placeholder a reveal waits on: `shape` (`'block' | 'line' | 'circle'`), `still` for no pulse.",
				},
			],
		},
	],
}

export default page
