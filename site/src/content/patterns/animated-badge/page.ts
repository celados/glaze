import source0 from '~/patterns/effects/animated-badge?pattern'

import type { DocPageData } from '../../types'

import Basic from './examples/basic'
import basicCode from './examples/basic.tsx?code'

const page: DocPageData = {
	sections: [
		{
			title: 'Statuses',
			text: `\`status\` is \`neutral\`, \`info\`, \`loading\`, \`success\`, \`warning\` or \`danger\`; changing it morphs the icon and tint and swaps the label. \`size\` is \`sm\` or \`md\`; \`pulse\` adds a halo, \`icon\` replaces the status glyph.`,
			example: { Component: Basic, code: basicCode },
		},
	],
	source: source0,
}

export default page
