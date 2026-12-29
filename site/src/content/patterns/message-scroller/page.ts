import source0 from '~/patterns/agents/message-scroller.tsx?pattern'

import type { DocPageData } from '../../types'

import Basic from './examples/basic'
import basicCode from './examples/basic.tsx?code'

const page: DocPageData = {
	sections: [
		{
			title: 'Basic',
			text: `Children are the turns. While at the end it follows new content (\`followOutput\`, on by default); scrolling up stops that and \`jumpToLatest\` shows a button back. \`anchorTurns\` pins a new user turn to the top instead, and \`onAtEndChange\` reports whether the end is in view. Scroll up, then press Stream.`,
			example: { Component: Basic, code: basicCode },
		},
	],
	source: source0,
}

export default page
