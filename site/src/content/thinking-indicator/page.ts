import type { DocPageData } from '../types'

import Basic from './examples/basic'
import basic from './examples/basic.tsx?code'
import Sizes from './examples/sizes'
import sizes from './examples/sizes.tsx?code'
import TextOnly from './examples/text-only'
import textOnly from './examples/text-only.tsx?code'
import Words from './examples/words'
import words from './examples/words.tsx?code'

const page: DocPageData = {
	sections: [
		{
			title: 'Basic',
			text: 'A glyph that morphs between a circle and an infinity sign, beside a label that rolls through *Thinking, Moonwalking, Planning, Refining* under a light sweep.',
			example: { Component: Basic, code: basic },
		},
		{
			title: 'Text only',
			text: '`showIcon={false}` drops the glyph, for an indicator inline before a streamed reply.',
			example: { Component: TextOnly, code: textOnly },
		},
		{
			title: 'Your words',
			text: '`words` and `interval` fit it to any work of unknown length, such as a page still fetching. One word stays put and is announced as written.',
			example: { Component: Words, code: words },
		},
		{
			title: 'Sizes',
			text: '`size` pins one density step; omitted, the indicator follows the size theme.',
			example: { Component: Sizes, code: sizes },
		},
	],
	design: `- The glyph is one SVG path morphing circle → infinity → reversed circle → infinity → circle in four equal quarters over 6s, eased in and out, forever. The two circles wind in opposite directions, so the loop keeps flowing.
- The label moves to the next word every 4000ms: the incoming word rises from 80% below in 0.24s, the outgoing one leaves 80% upward in a quicker 0.16s, both on cubic-bezier(0.4, 0, 0.2, 1), and they overlap.
- An invisible copy of the longest word reserves the width, so the cycle never shifts what sits next to the indicator.
- The sweep is a gradient wider than the text, clipped to the letterforms, sliding across every 1.5s.
- Screen readers hear one static "Thinking…" under \`role="status"\`; the cycling words are hidden from them, so nothing re-announces every few seconds.
- Reduced motion stops both the morph and the word cycle: a still infinity sign and the first word carry the same meaning without the movement.`,
	api: [
		{
			name: 'ThinkingIndicator',
			description:
				'A `<div role="status">`; native attributes and handlers land on it.',
			props: [
				{
					name: 'words',
					type: 'readonly string[]',
					default: "['Thinking', 'Moonwalking', 'Planning', 'Refining']",
					description:
						"The label's words, rolled through in order. One word stays put.",
				},
				{
					name: 'interval',
					type: 'number',
					default: '4000',
					description: 'Milliseconds between words.',
				},
				{
					name: 'showIcon',
					type: 'boolean',
					default: 'true',
					description:
						'Show the morphing glyph before the label. `false` is a text-only indicator.',
				},
				{
					name: 'label',
					type: 'string',
					description:
						'What a screen reader hears, once. Omitted, a single word is its own announcement, otherwise `Thinking…`.',
				},
				{
					name: 'size',
					type: "'default' | 'compact'",
					description:
						'Pins the density step; omitted, it follows the size theme.',
				},
				{
					name: 'styles',
					type: 'StyleArg',
					description: "StyleX overrides on the root, composed after Glaze's.",
				},
				{
					name: 'children',
					type: '—',
					description: 'Withheld: the label comes from `words`.',
				},
			],
		},
	],
}

export default page
