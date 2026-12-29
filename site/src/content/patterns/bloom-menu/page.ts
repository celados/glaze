import source0 from '~/patterns/blocks/bloom-menu?pattern'

import type { DocPageData } from '../../types'

import Basic from './examples/basic'
import basicCode from './examples/basic.tsx?code'

const page: DocPageData = {
	sections: [
		{
			title: 'Basic',
			text: `\`items\` are the actions, three to a row (\`label\` and an \`icon\` component); \`onSelect\` gets the chosen label. The behavior is UI SDK's \`Menu\`: arrow keys move through the actions and wrap, Escape, an outside press or the ✕ close it, and focus returns to the pill. The content sits in the top layer over the pill's shell, which springs to the panel's size in the page and back, so the grid reads as blooming inside it.`,
			example: { Component: Basic, code: basicCode },
		},
	],
	source: source0,
}

export default page
