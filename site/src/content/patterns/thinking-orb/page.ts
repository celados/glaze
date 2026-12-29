import source0 from '~/patterns/effects/thinking-orb?pattern'

import type { DocPageData } from '../../types'

import Basic from './examples/basic'
import basicCode from './examples/basic.tsx?code'

const page: DocPageData = {
	intro: `The orb engine and presets are vendored from Libraries.dev (\`vendor/orb\`, with its MIT \`LICENSE\`); \`ThinkingOrb\` attaches it to a canvas. The source’s cursor gravity is left out: it reaches beyond the orb’s bounds.`,
	sections: [
		{
			title: 'States',
			text: `\`state\` is one of nine geometries; \`size\` is 20, 32 or 64 (each tuned for its size); \`paused\` holds the current frame.`,
			example: { Component: Basic, code: basicCode },
		},
	],
	source: source0,
}

export default page
