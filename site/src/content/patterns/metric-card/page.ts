import source0 from '~/patterns/blocks/metric-card?pattern'

import type { DocPageData } from '../../types'

import Basic from './examples/basic'
import basicCode from './examples/basic.tsx?code'
import Synced from './examples/synced'
import syncedCode from './examples/synced.tsx?code'

const page: DocPageData = {
	sections: [
		{
			title: 'Basic',
			text: `\`label\` and \`data\` (\`{ label, value }\` points) are all it needs; \`kind\` is \`area\`, \`line\` or \`bar\`, \`color\` any CSS color. The delta compares the shown point with the first one, or with \`baseline\`.`,
			example: { Component: Basic, code: basicCode },
		},
		{
			title: 'Synced cards',
			text: `\`hoverIndex\` and \`onHoverChange\` share one hovered point between cards.`,
			example: { Component: Synced, code: syncedCode },
		},
	],
	source: source0,
}

export default page
