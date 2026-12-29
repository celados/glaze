import source0 from '~/patterns/agents/streaming-response.tsx?pattern'

import type { DocPageData } from '../../types'

import Basic from './examples/basic'
import basicCode from './examples/basic.tsx?code'

const page: DocPageData = {
	sections: [
		{
			title: 'Basic',
			text: `\`children\` is the answer so far; \`status\` is \`streaming\` (the default), \`complete\` or \`error\`. While streaming the content is a polite live region and the root is \`aria-busy\`; once it ends the footer fades in with what applies: copy (\`copyText\` or \`onCopy\`), retry (\`onRetry\`), helpful / not helpful on a complete answer (\`feedback\` / \`defaultFeedback\` / \`onFeedbackChange\`, \`'up' | 'down' | null\`) and the sources (\`sources\`, \`sourcesOpen\` / \`defaultSourcesOpen\` / \`onSourcesOpenChange\`). \`showActions={false}\` hides the footer, \`announce={false}\` silences the live region.`,
			example: { Component: Basic, code: basicCode, replay: true },
		},
	],
	design: `- The footer arrives only when streaming ends, with a 220ms fade and 4px rise; an answer that is already complete when it mounts shows it still.
- Copy and retry are UI SDK Buttons with a 0.9 press scale; copy swaps to a check for 1.6s.
- Helpful and not helpful are one choice, a UI SDK ToggleGroup: pressing one moves the choice, pressing it again clears it, and the arrows move between them.
- The sources are a UI SDK Collapsible: the favicon stack and count are the trigger, the citation list its panel (220ms height, fade and clip in, 140ms out), and the chevron turns on a spring.`,
	source: source0,
}

export default page
