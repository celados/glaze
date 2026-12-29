import type { PageMeta } from '../../types'

export default {
	title: 'Tool Approval',
	description:
		'A permission request for a tool call: its parameters behind View details, Allow once / Always allow / Deny, then the run’s status.',
	group: 'pattern-agents',
	upstream: {
		name: 'beUI',
		href: 'https://github.com/starc007/ui-components/tree/efbd54a98000ba430e701db8ce77994417159f24/components/agents/tool-approval.tsx',
	},
} satisfies PageMeta
