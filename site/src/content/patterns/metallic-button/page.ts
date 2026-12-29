import source0 from '~/patterns/effects/metallic-button?pattern'

import type { DocPageData } from '../../types'

import Basic from './examples/basic'
import basicCode from './examples/basic.tsx?code'
import Paused from './examples/paused'
import pausedCode from './examples/paused.tsx?code'

const page: DocPageData = {
	sections: [
		{
			title: 'Sizes',
			text: `\`size\` is \`sm\`, \`md\` (the default), \`lg\` or \`icon\`; glyphs are children. Hover scales it up a little and a press squeezes it (\`hoverScale\`, \`pressScale\`).`,
			example: { Component: Basic, code: basicCode },
		},
		{
			title: 'Paused',
			text: `\`paused\` stops the sheen, for a list of many buttons or a still screenshot.`,
			example: { Component: Paused, code: pausedCode },
		},
	],
	source: source0,
}

export default page
