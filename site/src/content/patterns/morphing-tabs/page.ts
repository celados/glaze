import source0 from '~/patterns/blocks/morphing-tabs?pattern'

import type { DocPageData } from '../../types'

import Basic from './examples/basic'
import basicCode from './examples/basic.tsx?code'

const page: DocPageData = {
	sections: [
		{
			title: 'Basic',
			text: `\`items\` are \`{ id, label, content }\` (plus \`icon\`, \`disabled\`). Dragging a tab calls \`onOrderChange\` with the new order of ids and its close button calls \`onClose\`; the list is yours to update, as here.`,
			example: { Component: Basic, code: basicCode },
		},
	],
	source: source0,
}

export default page
