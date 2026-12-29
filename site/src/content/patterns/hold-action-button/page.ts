import source0 from '~/patterns/effects/hold-action-button?pattern'

import type { DocPageData } from '../../types'

import Basic from './examples/basic'
import basicCode from './examples/basic.tsx?code'

const page: DocPageData = {
	sections: [
		{
			title: 'Basic',
			text: `Press and hold: the fill grows over \`holdDuration\` (1.6s by default) and \`onHoldComplete\` fires when it is full; releasing early drains it. \`type\` fills \`vertical\` (the default) or \`horizontal\`; \`holdingLabel\` and \`completeLabel\` replace the label while holding and after.`,
			example: { Component: Basic, code: basicCode },
		},
	],
	source: source0,
}

export default page
