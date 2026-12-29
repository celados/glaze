import source0 from '~/patterns/effects/bounce-toc?pattern'

import type { DocPageData } from '../../types'

import Basic from './examples/basic'
import basicCode from './examples/basic.tsx?code'

const page: DocPageData = {
	sections: [
		{
			title: 'Basic',
			text: `\`items\` are \`{ id, label }\` (plus \`href\`, \`icon\`, \`disabled\`); \`value\` and \`onValueChange\` hold the active one. Give an item \`href\` to make it a link.`,
			example: { Component: Basic, code: basicCode },
		},
	],
	source: source0,
}

export default page
