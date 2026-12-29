import source0 from '~/patterns/blocks/command-palette?pattern'

import type { DocPageData } from '../../types'

import Basic from './examples/basic'
import basicCode from './examples/basic.tsx?code'

const page: DocPageData = {
	sections: [
		{
			title: 'Basic',
			text: `\`items\` are the commands: a \`label\`, an optional \`group\` (rows are grouped in the order groups first appear), \`icon\`, \`hint\` (keys drawn as caps, split on spaces), \`badge\`, \`keywords\`, and the \`onSelect\` that runs before the palette closes. \`shortcut\` (UI SDK's syntax, \`mod+k\` by default) toggles it from anywhere; \`open\` / \`onOpenChange\` control it. The behavior is UI SDK's \`Dialog\` holding a \`Command\`: fuzzy filtering over labels, groups and keywords, arrow keys and the pointer move the highlight, Enter or a click runs a command, Escape clears the search and then closes, and focus returns to where it was.`,
			example: { Component: Basic, code: basicCode },
		},
	],
	source: source0,
}

export default page
