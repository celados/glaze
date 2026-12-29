import source0 from '~/patterns/agents/ai-sidebar.tsx?pattern'

import type { DocPageData } from '../../types'

import Basic from './examples/basic'
import basicCode from './examples/basic.tsx?code'

const page: DocPageData = {
	sections: [
		{
			title: 'Basic',
			text: `\`defaultItems\` (or \`items\` / \`onItemsChange\`) is the tree, \`defaultActiveId\` the selected row and \`defaultExpandedIds\` the open folders. Drag a row before, after or into another, or move the focused row with Alt+Shift+Arrow; each row’s menu offers the same moves and Rename. \`onMove\` and \`onRename\` may return a promise: a rejection rolls the change back and calls \`onMoveError\`.`,
			example: { Component: Basic, code: basicCode },
		},
	],
	source: source0,
}

export default page
