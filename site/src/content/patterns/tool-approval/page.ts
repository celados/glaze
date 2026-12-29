import source0 from '~/patterns/agents/tool-approval.tsx?pattern'

import type { DocPageData } from '../../types'

import Basic from './examples/basic'
import basicCode from './examples/basic.tsx?code'

const page: DocPageData = {
	sections: [
		{
			title: 'Basic',
			text: `The app owns \`status\`: \`pending\` shows Allow once, Always allow (with \`onAlwaysAllow\`) and Deny; \`approving\` and \`running\` are busy, \`approved\` and \`complete\` succeed, \`denied\` and \`error\` fail, each with its badge. \`parameters\` (\`{ id, label, value }\`) sit behind View details (\`open\` / \`defaultOpen\` / \`onOpenChange\`), which folds once the request is answered; \`ToolApprovalCode\` shows a command in a value.`,
			example: { Component: Basic, code: basicCode, replay: true },
		},
	],
	design: `- View details is a UI SDK Collapsible; the answer buttons are UI SDK Buttons with a 0.97 press scale, and they leave through the same height-and-fade disclosure once the status moves on from \`pending\`.
- The badge takes the status roles: warning while pending, info while busy, success, danger.
- A late click after the status moved on does nothing: each handler checks \`pending\` first.`,
	source: source0,
}

export default page
