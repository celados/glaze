import source0 from '~/patterns/effects/expanding-arrow-button?pattern'

import type { DocPageData } from '../../types'

import Basic from './examples/basic'
import basicCode from './examples/basic.tsx?code'

const page: DocPageData = {
	sections: [
		{
			title: 'Basic',
			text: `The label is the children; the button fills its container’s width.`,
			example: { Component: Basic, code: basicCode },
		},
	],
	source: source0,
}

export default page
