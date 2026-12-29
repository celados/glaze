import source0 from '~/patterns/blocks/infinite-masonry?pattern'

import type { DocPageData } from '../../types'

import Basic from './examples/basic'
import basicCode from './examples/basic.tsx?code'

const page: DocPageData = {
	sections: [
		{
			title: 'Basic',
			text: `\`renderItem\` draws an item (it receives an accessor), \`getItemKey\` keys it and \`estimateSize\` guesses its height before it is measured. \`onLoadMore\` fires near the end while \`hasMore\`; \`loading\`, \`error\` / \`onRetry\`, \`emptyState\` and \`endState\` cover the edges. Columns follow \`minColumnWidth\` and \`maxColumns\`.`,
			example: { Component: Basic, code: basicCode },
		},
	],
	source: source0,
}

export default page
