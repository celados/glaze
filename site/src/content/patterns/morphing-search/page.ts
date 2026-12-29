import source0 from '~/patterns/blocks/morphing-search?pattern'

import type { DocPageData } from '../../types'

import Basic from './examples/basic'
import basicCode from './examples/basic.tsx?code'

const page: DocPageData = {
	sections: [
		{
			title: 'Basic',
			text: `\`items\` are the results (\`title\`, \`description\`, \`keywords\`, \`icon\`, \`onSelect\`); \`onSelect\` on the search gets the chosen item, \`onQueryChange\` the text. \`shortcut\` is a key that opens it while focus is not in a text field (\`f\` by default, \`""\` for none); \`iconOnly\` draws a 48px button instead of the field; \`open\` / \`defaultOpen\` / \`onOpenChange\` control it. The field is UI SDK's \`DialogTrigger\` and the panel its \`Dialog\` holding a \`Command\` with \`contains\` filtering: arrows and the pointer move the highlight, Enter or a click runs a result, Escape clears the text and then closes, and focus returns to the field. The glass springs out of the field in the page while the panel is revealed over it in the top layer.`,
			example: { Component: Basic, code: basicCode },
		},
	],
	source: source0,
}

export default page
