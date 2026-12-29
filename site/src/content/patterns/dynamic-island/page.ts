import source0 from '~/patterns/blocks/dynamic-island?pattern'

import type { DocPageData } from '../../types'

import Basic from './examples/basic'
import basicCode from './examples/basic.tsx?code'

const page: DocPageData = {
	sections: [
		{
			title: 'Basic',
			text: `\`DynamicIsland\` shows \`compact\` while \`view\` is \`null\` and the \`DynamicIslandView\` whose \`id\` is \`view\` otherwise, springing its size between them. The timer view uses \`NumberTicker\` from the text-motion pattern and the music view \`attachIslandEqualizer\` from the pattern’s \`motion.ts\`.`,
			example: { Component: Basic, code: basicCode },
		},
	],
	source: source0,
}

export default page
