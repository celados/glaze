import source0 from '~/patterns/effects/preview-rail?pattern'

import type { DocPageData } from '../../types'

import Horizontal from './examples/horizontal'
import horizontalCode from './examples/horizontal.tsx?code'
import Vertical from './examples/vertical'
import verticalCode from './examples/vertical.tsx?code'

const page: DocPageData = {
	sections: [
		{
			title: 'Vertical',
			text: `\`items\` are \`{ id, label, description, href }\`; \`defaultActiveId\` or \`activeId\` / \`onActiveChange\` hold the open one. The rail fills the height you give it.`,
			example: { Component: Vertical, code: verticalCode },
		},
		{
			title: 'Horizontal',
			text: `\`orientation="horizontal"\` lays the same items out in a row.`,
			example: { Component: Horizontal, code: horizontalCode },
		},
	],
	source: source0,
}

export default page
