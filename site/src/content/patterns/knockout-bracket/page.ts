import source0 from '~/patterns/blocks/knockout-bracket?pattern'

import type { DocPageData } from '../../types'

import Basic from './examples/basic'
import basicCode from './examples/basic.tsx?code'

const page: DocPageData = {
	sections: [
		{
			title: 'Basic',
			text: `\`rounds\` are the matches per round, each with two sides and their scores; \`initialRound\` picks the round shown first and \`thirdPlace\` adds the playoff below the final.`,
			example: { Component: Basic, code: basicCode },
		},
	],
	source: source0,
}

export default page
