import source0 from '~/patterns/effects/stateful-button?pattern'

import type { DocPageData } from '../../types'

import Basic from './examples/basic'
import basicCode from './examples/basic.tsx?code'

const page: DocPageData = {
	sections: [
		{
			title: 'Basic',
			text: `\`state\` is \`idle\`, \`loading\`, \`success\` or \`error\`; the app owns it. \`loadingText\`, \`successText\` and \`errorText\` replace the label in each state, the width springs between them, and \`icon\` sits on the \`iconPosition\` side while idle.`,
			example: { Component: Basic, code: basicCode },
		},
	],
	source: source0,
}

export default page
