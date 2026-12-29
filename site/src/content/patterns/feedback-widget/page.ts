import source0 from '~/patterns/blocks/feedback-widget?pattern'

import type { DocPageData } from '../../types'

import Basic from './examples/basic'
import basicCode from './examples/basic.tsx?code'

const page: DocPageData = {
	sections: [
		{
			title: 'Basic',
			text: `\`onSubmit\` gets \`{ message }\`; while its Promise runs the panel shows Sending and refuses Escape and outside presses, a rejection shows a retry, and success shows a check and closes after a moment. \`position\` puts it \`bottom-right\` (default) or \`bottom-left\` of its positioned parent; \`title\`, \`placeholder\` and \`icon\` change the words and the button's glyph. The behavior is UI SDK's \`Popover\`, rendered \`inline\` inside the shell so the shell can clip it as it grows from the button. This example fails the first send.`,
			example: { Component: Basic, code: basicCode },
		},
	],
	source: source0,
}

export default page
