import source0 from '~/patterns/agents/citations.tsx?pattern'

import type { DocPageData } from '../../types'

import Basic from './examples/basic'
import basicCode from './examples/basic.tsx?code'

const page: DocPageData = {
	sections: [
		{
			title: 'Basic',
			text: `\`Citation\` is the inline marker (\`citationId\`, its \`index\` and the shared \`idPrefix\`); it links to the matching row of \`Citations\`, which lists the \`citations\` (\`{ id, title, domain, url }\`) under a Sources button (\`title\`, \`defaultOpen\`). \`CitationStack\` and \`CitationList\` are the two halves on their own.`,
			example: { Component: Basic, code: basicCode },
		},
	],
	source: source0,
}

export default page
