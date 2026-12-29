import source0 from '~/patterns/effects/expandable-control?pattern'

import type { DocPageData } from '../../types'

import Basic from './examples/basic'
import basicCode from './examples/basic.tsx?code'

const page: DocPageData = {
	sections: [
		{
			title: 'Basic',
			text: `\`ExpandableButton\` shows \`icon\` and unfolds to \`label\`. \`ExpandableChip\` shows \`label\` and unfolds to its \`actionIcon\` (named by \`actionLabel\`), which calls \`onAction\`. Both can be controlled with \`expanded\` / \`onExpandedChange\`.`,
			example: { Component: Basic, code: basicCode },
		},
	],
	source: source0,
}

export default page
