import source0 from '~/patterns/blocks/overflow-actions?pattern'

import type { DocPageData } from '../../types'

import Basic from './examples/basic'
import basicCode from './examples/basic.tsx?code'

const page: DocPageData = {
	sections: [
		{
			title: 'Basic',
			text: `\`primaryActions\` always show; \`overflowActions\` unfold when the more button is pressed (\`expanded\` / \`onExpandedChange\`, labelled by \`openLabel\` and \`closeLabel\`). \`onAction\` receives the pressed action, and the bar folds back unless \`collapseOnAction={false}\`.`,
			example: { Component: Basic, code: basicCode },
		},
	],
	source: source0,
}

export default page
