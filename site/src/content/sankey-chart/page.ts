import type { DocPageData } from '../types'

import { BKLIT } from '../charts/api'
import Basic from './examples/basic'
import basic from './examples/basic.tsx?code'
import Styled from './examples/styled'
import styled from './examples/styled.tsx?code'

const page: DocPageData = {
	intro: BKLIT,
	sections: [
		{
			title: 'Basic',
			text: '`nodes` are the stages; `links` join them by node index, as wide as their `value`. Columns come from the links. Hover a node or a link: the flows connected to it stay and the rest dim, and the tooltip shows the value.',
			example: { Component: Basic, code: basic },
		},
		{
			title: 'Node and link styles',
			text: '`nodeWidth` and `nodePadding` size the node bars and the gaps between them. `node` sets their fill, corner (`lineCap`) and label orientation; `link` picks gradient or solid strokes, opacities and patterns.',
			example: { Component: Styled, code: styled },
		},
	],
	design: `- Links are gradients from their source node's color to their target's by default.
- Hover dims everything not connected to the hovered node or link, so a whole path through the diagram reads at once.
- On entrance the node bars grow in, staggered, and their labels slide in after them.`,
	api: [
		{
			name: 'SankeyChart',
			props: [
				{
					name: 'data',
					type: 'SankeyData',
					description:
						'`{ nodes: [{ name, category? }], links: [{ source, target, value }] }`; links reference nodes by index.',
				},
				{
					name: 'nodeWidth, nodePadding',
					type: 'number',
					default: '16, 24',
					description: 'Node bar width, and the gap between nodes of a column.',
				},
				{
					name: 'link, node, tooltip',
					type: 'object | boolean',
					description:
						'Link styles, node and label styles, and the tooltip (value format, custom renderers).',
				},
				{
					name: 'hoveredNodeIndex, onNodeHoverChange',
					type: 'number | null, (index) => void',
					description: 'Controlled node hover, for example from a legend.',
				},
				{
					name: 'aspectRatio, ariaLabel',
					type: 'string',
					default: "'2 / 1'",
					description: 'Shape and accessible name.',
				},
			],
		},
	],
}

export default page
