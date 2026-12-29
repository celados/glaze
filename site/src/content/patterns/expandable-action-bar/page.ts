import source0 from '~/patterns/blocks/expandable-action-bar?pattern'

import type { DocPageData } from '../../types'

import Basic from './examples/basic'
import basicCode from './examples/basic.tsx?code'

const page: DocPageData = {
	sections: [
		{
			title: 'Basic',
			text: `\`items\` are \`{ id, label, icon, badge?, shortcut? }\`; \`activeId\` marks the current one and \`onAction\` receives the pressed item. It expands on hover and focus (\`expandOnHover\`, \`expandOnFocus\`, \`collapseDelay\`), or under your control with \`expanded\` / \`onExpandedChange\`.`,
			example: { Component: Basic, code: basicCode },
		},
	],
	source: source0,
}

export default page
