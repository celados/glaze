import source0 from '~/patterns/blocks/swipeable-list?pattern'

import type { DocPageData } from '../../types'

import Basic from './examples/basic'
import basicCode from './examples/basic.tsx?code'

const page: DocPageData = {
	sections: [
		{
			title: 'Basic',
			text: `Each item has \`leftActions\` and \`rightActions\` (\`{ id, label, icon, tone }\`, \`icon\` a function so it renders only when revealed). Swipe or drag a row past \`revealThreshold\` to open its actions; \`onAction\` receives the row and the action. One row is open at a time (\`value\` / \`onValueChange\`).`,
			example: { Component: Basic, code: basicCode },
		},
	],
	source: source0,
}

export default page
