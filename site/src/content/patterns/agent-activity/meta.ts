import type { PageMeta } from '../../types'

export default {
	title: 'Agent Activity',
	description:
		'An agent run as it streams (reasoning, steps, searches, tool calls or a trace), gliding in a capped box and folding into a summary when done.',
	group: 'pattern-agents',
	upstream: {
		name: 'beUI',
		href: 'https://github.com/starc007/ui-components/tree/efbd54a98000ba430e701db8ce77994417159f24/components/agents/agent-activity',
	},
} satisfies PageMeta
