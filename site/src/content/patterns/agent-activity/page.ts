import source0 from '~/patterns/agents/agent-activity.tsx?pattern'

import type { DocPageData } from '../../types'

import Mixed from './examples/mixed'
import mixedCode from './examples/mixed.tsx?code'
import Text from './examples/text'
import textCode from './examples/text.tsx?code'

const page: DocPageData = {
	sections: [
		{
			title: 'Mixed',
			text: `\`items\` is the run so far, appended or updated as events stream; each has an \`id\` and a \`type\`: \`step\` (\`label\`, \`status\` \`pending\` / \`active\` / \`complete\`, \`meta\`), \`text\` (\`content\`), \`search\` (\`query\`, \`results\`, \`moreCount\`), \`tool\` (\`action\`, \`target\`, \`additions\`, \`deletions\`) or \`trace\` (\`kind\`, \`label\`, \`detail\`). While \`status\` is \`working\` a status line leads (\`activeLabel\`, derived from the item types by default); on \`complete\` it becomes a summary (\`summary\`) that opens and closes the rows.`,
			example: { Component: Mixed, code: mixedCode, replay: true },
		},
		{
			title: 'Reasoning text',
			text: `\`text\` items are freeform, so a partial sentence updates in place. Steps and text summarize as "Thought for" \`duration\` seconds. \`maxHeight\` caps the box (208px by default); \`collapseOnComplete={false}\` leaves the rows open, and \`open\` / \`defaultOpen\` / \`onOpenChange\` control the disclosure after the run.`,
			example: { Component: Text, code: textCode, replay: true },
		},
	],
	design: `- While working, new rows enter on the layout spring and the stream glides up by one transform inside the capped box, its top edge masked over 12px, instead of jumping the scroll position.
- When the run completes the summary is a UI SDK Collapsible trigger; the rows fold on the kit's disclosure (220ms in, 140ms out), and a capped log scrolls in a ScrollArea, reopening at its top.
- Reduced motion drops the glide and the folds; a reduced-motion demo can complete at once and stay open.`,
	source: source0,
}

export default page
