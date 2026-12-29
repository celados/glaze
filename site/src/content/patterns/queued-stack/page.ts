import source0 from '~/patterns/agents/queued-stack.tsx?pattern'

import type { DocPageData } from '../../types'

import Basic from './examples/basic'
import basicCode from './examples/basic.tsx?code'

const page: DocPageData = {
	intro: `The composer owns the queue: give \`InputMessage\` (from \`@celados/glaze/input-message\`) the \`queue\` with \`showQueue={false}\`, and the stack the same \`queue\` and \`onQueueChange\`. \`bottom\` is the composer’s height plus a gap, measured here with a \`ResizeObserver\`.`,
	sections: [
		{
			title: 'Basic',
			text: `Hover or focus the pile to fan it out, drag to reorder, the pencil or a double click to edit a message back into the composer, the cross to remove it. Send now (\`onSteer\`) sends it into the running reply through the composer’s \`apiRef\`.`,
			example: { Component: Basic, code: basicCode },
		},
	],
	source: source0,
}

export default page
