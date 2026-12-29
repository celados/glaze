import source0 from '~/patterns/blocks/expandable-tabs?pattern'

import type { DocPageData } from '../../types'

import Basic from './examples/basic'
import basicCode from './examples/basic.tsx?code'

const page: DocPageData = {
	sections: [
		{
			title: 'Basic',
			text: `\`items\` are \`{ id, label, icon, content }\`; choosing a tab opens its \`content\` in a panel that resizes between tabs, and choosing it again closes it. \`value\` / \`onValueChange\` control it.`,
			example: { Component: Basic, code: basicCode },
		},
	],
	source: source0,
}

export default page
