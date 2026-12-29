import source0 from '~/patterns/effects/wheel-picker?pattern'

import type { DocPageData } from '../../types'

import Basic from './examples/basic'
import basicCode from './examples/basic.tsx?code'

const page: DocPageData = {
	sections: [
		{
			title: 'Basic',
			text: `A wheel is UI SDK's single-choice \`Listbox\` bound with \`bindScrollPicker\`: \`options\` are strings or \`{ label, value, disabled }\`, \`value\` and \`onValueChange\` hold the choice. A disabled option is passed over. \`visibleCount\` and \`itemHeight\` set the drum, \`sound\` plays a tick as options pass the center.`,
			example: { Component: Basic, code: basicCode },
		},
	],
	source: source0,
}

export default page
