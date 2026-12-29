import type { DocPageData } from '../types'

import Basic from './examples/basic'
import basic from './examples/basic.tsx?code'
import Fit from './examples/fit'
import fit from './examples/fit.tsx?code'
import Motion from './examples/motion'
import motion from './examples/motion.tsx?code'

const page: DocPageData = {
	intro:
		"A frame that keeps media in a fixed ratio, after beUI's AspectRatio, as two style functions from `@celados/glaze/stylex/aspect-ratio`: `aspectRatio({ ratio })` on the frame and `aspectRatioFill()` on the layer inside it. There is no component; spread them on your own elements.",
	sections: [
		{
			title: 'Basic',
			text: 'The frame is full width, clipped and as tall as its ratio says. Extra StyleX styles compose after the recipe, so corners and a background are yours.',
			example: { Component: Basic, code: basic },
		},
		{
			title: 'Fit',
			text: "`fit` is the layer's `object-fit`: `cover` (the default) crops to fill, `contain` letterboxes. A frame that is itself an `<img>`, `<video>` or `<canvas>` takes `fit` directly.",
			example: { Component: Fit, code: fit },
		},
		{
			title: 'Animated ratio',
			text: '`attachAspectRatioMotion` from `@celados/glaze/motion/aspect-ratio`, attached through `motion()`, glides the frame to a new ratio instead of snapping.',
			example: { Component: Motion, code: motion },
		},
	],
	design: `- Any finite, positive ratio works; anything else throws, so a bad ratio is caught where it is written.
- The fill layer sits absolutely, edge to edge, so it can hold an image, a video or content to center.
- The morph animates the \`aspect-ratio\` itself on beUI's shared layout spring, so the frame's height and a \`cover\` image's crop scale together. A change mid-glide continues from the shown ratio, and reduced motion skips the glide.
- The frame writes its target ratio to \`data-aspect-ratio\`, which the motion reads; a later \`class\` would replace the recipe's, so compose styles instead.`,
	api: [
		{
			name: 'aspectRatio(options, ...styles)',
			description:
				'The frame, as spreadable attributes (`class`, `style`, `data-aspect-ratio`).',
			props: [
				{
					name: 'ratio',
					type: 'number',
					description:
						'Width divided by height, e.g. `16 / 9`. Finite and positive.',
				},
				{
					name: 'fit',
					type: "'cover' | 'contain' | 'fill' | 'none'",
					default: "'cover'",
					description:
						'`object-fit` for a frame that is itself an `<img>`, `<video>` or `<canvas>`.',
				},
			],
		},
		{
			name: 'aspectRatioFill(options?, ...styles)',
			description: 'A layer that fills the frame, edge to edge.',
			props: [
				{
					name: 'fit',
					type: "'cover' | 'contain' | 'fill' | 'none'",
					default: "'cover'",
					description: "The layer's `object-fit`.",
				},
			],
		},
		{
			name: 'attachAspectRatioMotion(frame)',
			description:
				'`@celados/glaze/motion/aspect-ratio`. Glides the frame to each new ratio on the layout spring; returns its cleanup. Attach with `ref={motion(attachAspectRatioMotion)}`.',
			props: [],
		},
	],
}

export default page
