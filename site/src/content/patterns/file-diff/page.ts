import source0 from '~/patterns/agents/file-diff.tsx?pattern'

import type { DocPageData } from '../../types'

import Basic from './examples/basic'
import basicCode from './examples/basic.tsx?code'

const page: DocPageData = {
	sections: [
		{
			title: 'Basic',
			text: `\`lines\` are \`{ id, type?, oldLine?, newLine?, content }\` with \`type\` \`added\`, \`removed\` or context (the default); the header counts the additions and deletions. When \`status\` turns \`streaming\` the panel opens and its log follows the newest line; on \`complete\` it folds (\`collapseOnComplete\`, on by default), and the header opens it again (\`open\` / \`defaultOpen\` / \`onOpenChange\`). \`copyText\` or \`onCopy\` adds the copy button, \`maxHeight\` caps the log and \`language\` picks the highlighter's grammar.`,
			example: { Component: Basic, code: basicCode, replay: true },
		},
	],
	design: `- The header is a UI SDK Collapsible trigger and the lines its panel: a disclosure (\`aria-expanded\`, Enter and Space). The panel's height, fade and top clip run 220ms in and 140ms out on an ease-out; reduced motion keeps the fade.
- The log is a ScrollArea with \`stickToEnd\` while streaming, so the newest line stays in view until the reader scrolls up.
- Highlighting loads \`@pierre/highlights\` on first use (GitHub high-contrast, \`light-dark()\` colors) and shows the plain lines until it arrives.`,
	source: source0,
}

export default page
