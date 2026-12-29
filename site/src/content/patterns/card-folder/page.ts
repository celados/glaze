import source0 from '~/patterns/blocks/card-folder?pattern'

import type { DocPageData } from '../../types'

import Basic from './examples/basic'
import basicCode from './examples/basic.tsx?code'

const page: DocPageData = {
	sections: [
		{
			title: 'Basic',
			text: `\`card\` is the artwork you draw (here a dark card whose digits swap with \`DigitSwap\` from the text-motion pattern); \`title\`, \`cardNumber\`, \`expiry\` and \`cvv\` fill the sleeve. \`open\` / \`onOpenChange\` hold the folder, \`detailsVisible\` / \`onDetailsVisibleChange\` the masked digits; both have \`default…\` forms.`,
			example: { Component: Basic, code: basicCode },
		},
	],
	source: source0,
}

export default page
