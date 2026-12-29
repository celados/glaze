import source0 from '~/patterns/agents/confirmation.tsx?pattern'

import type { DocPageData } from '../../types'

import Basic from './examples/basic'
import basicCode from './examples/basic.tsx?code'

const page: DocPageData = {
	sections: [
		{
			title: 'Basic',
			text: `Phrase \`title\` so Approve and Deny answer it. \`state\` is \`requested\` (the buttons), \`approved\` or \`denied\` (the answer, at the same height); \`onApprove\` and \`onDeny\` move it on. \`confirmationStateOf\` maps an AI SDK tool part’s state onto these three.`,
			example: { Component: Basic, code: basicCode },
		},
	],
	source: source0,
}

export default page
