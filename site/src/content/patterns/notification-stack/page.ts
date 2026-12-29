import source0 from '~/patterns/blocks/notification-stack?pattern'

import type { DocPageData } from '../../types'

import Basic from './examples/basic'
import basicCode from './examples/basic.tsx?code'

const page: DocPageData = {
	sections: [
		{
			title: 'Basic',
			text: `\`items\` are the notifications; \`maxVisible\` cards show in the stack. Clicking it expands the list (\`expanded\` / \`onExpandedChange\`), and \`onViewAll\` adds a link at its end.`,
			example: { Component: Basic, code: basicCode },
		},
	],
	source: source0,
}

export default page
