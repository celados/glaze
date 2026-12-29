import source0 from '~/patterns/blocks/prediction-market?pattern'

import type { DocPageData } from '../../types'

import Basic from './examples/basic'
import basicCode from './examples/basic.tsx?code'

const page: DocPageData = {
	intro: `Quotes are display calculations, not trade execution: \`onTrade\` hands your app the order to place.`,
	sections: [
		{
			title: 'Basic',
			text: `\`outcomes\` carry the prices, \`balance\` and \`positions\` the account; \`quickAmounts\` and \`minTrade\` shape the amount field. Signed out (\`authenticated={false}\`), the button calls \`onSignIn\` instead.`,
			example: { Component: Basic, code: basicCode },
		},
	],
	source: source0,
}

export default page
