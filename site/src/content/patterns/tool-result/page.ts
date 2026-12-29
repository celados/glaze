import source0 from '~/patterns/agents/tool-result.tsx?pattern'

import type { DocPageData } from '../../types'

import Request from './examples/request'
import requestCode from './examples/request.tsx?code'
import Terminal from './examples/terminal'
import terminalCode from './examples/terminal.tsx?code'

const page: DocPageData = {
	sections: [
		{
			title: 'Terminal',
			text: `\`tool\`, \`title\` and \`meta\` head the result; \`kind\` (\`terminal\`, \`request\` or \`custom\`) picks the icon unless \`icon\` is given. While \`status\` is \`running\` the log stays open and follows its output; on \`success\`, \`error\` or \`cancelled\` it folds (\`collapseOnComplete\`, on by default). \`ToolResultOutput\` is the wrapped, highlighted output; \`copyText\` / \`onCopy\` and \`onRetry\` add the footer's buttons.`,
			example: { Component: Terminal, code: terminalCode, replay: true },
		},
		{
			title: 'Request',
			text: `Any content goes in the log: here a JSON response in \`AgentCode\`, which keeps long lines unwrapped and scrolls sideways. \`collapseOnComplete={false}\` keeps a failed result open.`,
			example: { Component: Request, code: requestCode },
		},
	],
	design: `- The header is a UI SDK Collapsible trigger: title, meta, tool and status swap with a rolling text change (Action Swap's roll).
- The log is a ScrollArea capped at \`maxHeight\` (220px), with \`stickToEnd\` while it runs; \`role="log"\` announces new output politely.
- Copy shows a check for 1.6s; a refused clipboard shows nothing rather than a false success.`,
	source: source0,
}

export default page
