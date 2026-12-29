import source0 from '~/patterns/effects/bouncy-accordion?pattern'

import type { DocPageData } from '../../types'

import Basic from './examples/basic'
import basicCode from './examples/basic.tsx?code'

const page: DocPageData = {
	sections: [
		{
			title: 'Basic',
			text: `UI SDK's \`Accordion\` with one row open at a time: \`items\` carry an \`id\`, \`title\`, \`description\` and \`icon\`; \`value\`, \`defaultValue\` and \`onValueChange\` hold the open row's id, or \`null\`. Set \`collapsible\` to \`false\` to keep one row open. Reduced motion settles every row at once.`,
			example: { Component: Basic, code: basicCode },
		},
	],
	source: source0,
}

export default page
