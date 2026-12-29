import source0 from '~/patterns/effects/tilt-card?pattern'

import type { DocPageData } from '../../types'

import Basic from './examples/basic'
import basicCode from './examples/basic.tsx?code'

const page: DocPageData = {
	sections: [
		{
			title: 'Basic',
			text: `The card tilts while the pointer is over it and springs flat when it leaves. \`tiltStyles\` in \`tilt.ts\` holds the sample card’s label, title and description styles.`,
			example: { Component: Basic, code: basicCode },
		},
	],
	source: source0,
}

export default page
