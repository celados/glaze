import source0 from '~/patterns/agents/todo-list.tsx?pattern'

import type { DocPageData } from '../../types'

import Basic from './examples/basic'
import basicCode from './examples/basic.tsx?code'

const page: DocPageData = {
	sections: [
		{
			title: 'Basic',
			text: `\`items\` are \`{ id, title, status, progress?, detail? }\` with \`status\` \`pending\`, \`in-progress\`, \`completed\` or \`cancelled\`; the header counts them. The list opens and closes from its header (\`open\` / \`onOpenChange\`), and \`collapseOnComplete\` folds it once everything is done.`,
			example: { Component: Basic, code: basicCode, replay: true },
		},
	],
	source: source0,
}

export default page
