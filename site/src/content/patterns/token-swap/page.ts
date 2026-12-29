import source0 from '~/patterns/blocks/token-swap?pattern'

import type { DocPageData } from '../../types'

import Basic from './examples/basic'
import basicCode from './examples/basic.tsx?code'

const page: DocPageData = {
	sections: [
		{
			title: 'Basic',
			text: `\`tokens\` and \`chains\` fill the pickers and \`defaultFromId\` / \`defaultToId\` choose the starting pair; with no props it shows sample data.`,
			example: { Component: Basic, code: basicCode },
		},
	],
	source: source0,
}

export default page
