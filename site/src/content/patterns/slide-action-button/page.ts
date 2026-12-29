import source0 from '~/patterns/effects/slide-action-button?pattern'

import type { DocPageData } from '../../types'

import Basic from './examples/basic'
import basicCode from './examples/basic.tsx?code'

const page: DocPageData = {
	sections: [
		{
			title: 'Basic',
			text: `Dragging past \`threshold\` (a fraction of the track) completes it and calls \`onComplete\`; short of it, the thumb springs back. \`completeLabel\` shows once done, and the control resets after \`resetDelay\`.`,
			example: { Component: Basic, code: basicCode },
		},
	],
	source: source0,
}

export default page
