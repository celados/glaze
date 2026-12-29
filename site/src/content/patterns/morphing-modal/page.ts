import source0 from '~/patterns/effects/morphing-modal?pattern'

import type { DocPageData } from '../../types'

import Basic from './examples/basic'
import basicCode from './examples/basic.tsx?code'

const page: DocPageData = {
	sections: [
		{
			title: 'Basic',
			text: `UI SDK's modal \`Dialog\` with a backdrop. The child is the current view: give each view its own \`data-view\`, and when it changes the panel springs to the new height while the old view blurs out. \`placement\` raises it from the bottom edge or centers it; \`open\` and \`onOpenChange\` control it, and \`title\` names it.`,
			example: { Component: Basic, code: basicCode },
		},
	],
	source: source0,
}

export default page
