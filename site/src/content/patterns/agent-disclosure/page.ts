import source0 from '~/patterns/agents/agent-disclosure.tsx?pattern'

import type { DocPageData } from '../../types'

import Basic from './examples/basic'
import basicCode from './examples/basic.tsx?code'

const page: DocPageData = {
	sections: [
		{
			title: 'Basic',
			text: `\`open\` opens and closes it; the content keeps its own height (or \`openHeight\`, a number). It is only the region: the button that toggles it, with \`aria-expanded\` and \`aria-controls\`, is yours.`,
			example: { Component: Basic, code: basicCode },
		},
	],
	source: source0,
}

export default page
