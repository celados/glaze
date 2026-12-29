import source0 from '~/patterns/agents/loading-states.tsx?pattern'

import type { DocPageData } from '../../types'

import Progress from './examples/progress'
import progressCode from './examples/progress.tsx?code'
import Reasoning from './examples/reasoning'
import reasoningCode from './examples/reasoning.tsx?code'

const page: DocPageData = {
	sections: [
		{
			title: 'Progress',
			text: `\`AgentProgress\` shows \`label\` with a ticking timer from \`initialSeconds\`; pass \`elapsedSeconds\` to drive it yourself and \`running={false}\` to stop it.`,
			example: { Component: Progress, code: progressCode },
		},
		{
			title: 'Reasoning text',
			text: `\`ReasoningText\` cycles \`phrases\` every \`interval\` ms under a shimmer; \`variant\` is \`cascade\`, \`swap\` or \`scramble\`.`,
			example: { Component: Reasoning, code: reasoningCode },
		},
	],
	source: source0,
}

export default page
