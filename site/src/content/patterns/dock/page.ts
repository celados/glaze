import source0 from '~/patterns/effects/dock?pattern'

import type { DocPageData } from '../../types'

import Basic from './examples/basic'
import basicCode from './examples/basic.tsx?code'

const page: DocPageData = {
	sections: [
		{
			title: 'Basic',
			text: `\`DockItem\` with \`onClick\` is a button; \`active\` puts the pill under it, and the pill springs to the next active item. \`DockSeparator\` splits groups; \`size\` on \`Dock\` sets every item’s square.`,
			example: { Component: Basic, code: basicCode },
		},
	],
	source: source0,
}

export default page
