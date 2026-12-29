import source0 from '~/patterns/blocks/wallet-card?pattern'

import type { DocPageData } from '../../types'

import Basic from './examples/basic'
import basicCode from './examples/basic.tsx?code'

const page: DocPageData = {
	sections: [
		{
			title: 'Basic',
			text: `\`accounts\` and \`accountId\` / \`onAccountChange\` drive the switcher; \`balance\` and \`defaultChange\` the headline. \`onSend\`, \`onDeposit\`, \`onSwap\` and \`onBuy\` are the action row; \`onSearchChange\` / \`onSearchSubmit\` the search.`,
			example: { Component: Basic, code: basicCode },
		},
	],
	source: source0,
}

export default page
