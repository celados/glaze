import type { PageMeta } from '../../types'

export default {
	title: 'Tool Result',
	description:
		"A tool call's live output in a capped log that follows it, with its status, copy and run-again, folding once it passes.",
	group: 'pattern-agents',
	upstream: {
		name: 'beUI',
		href: 'https://github.com/starc007/ui-components/tree/efbd54a98000ba430e701db8ce77994417159f24/components/agents/tool-result.tsx',
	},
} satisfies PageMeta
