import source0 from '~/patterns/effects/pull-to-refresh?pattern'

import type { DocPageData } from '../../types'

import Basic from './examples/basic'
import basicCode from './examples/basic.tsx?code'

const page: DocPageData = {
	sections: [
		{
			title: 'Basic',
			text: `Pull the list down from its top with a mouse or a finger. \`onRefresh\` may return a promise: the feed holds open, \`aria-busy\`, until it settles. \`refreshing\` holds it from outside; \`threshold\`, \`maxPull\` and \`holdDistance\` set the distances, and the three labels can be replaced.`,
			example: { Component: Basic, code: basicCode },
		},
	],
	source: source0,
}

export default page
