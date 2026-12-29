import source0 from '~/patterns/agents/code-block.tsx?pattern'

import type { DocPageData } from '../../types'

import Basic from './examples/basic'
import basicCode from './examples/basic.tsx?code'

const page: DocPageData = {
	sections: [
		{
			title: 'Basic',
			text: `\`code\` is the text the copy button copies; pass \`html\` too for highlighted markup (the block does not highlight). \`filename\` heads it, \`lineNumbers\` numbers it, \`maxHeight\` scrolls a long one and \`hideHeader\` drops the header.`,
			example: { Component: Basic, code: basicCode },
		},
	],
	source: source0,
}

export default page
