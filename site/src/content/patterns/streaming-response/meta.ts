import type { PageMeta } from '../../types'

export default {
	title: 'Streaming Response',
	description:
		'An assistant answer that streams in politely, then settles into copy, retry, helpful / not helpful and a folding list of its sources.',
	group: 'pattern-agents',
	upstream: {
		name: 'beUI',
		href: 'https://github.com/starc007/ui-components/tree/efbd54a98000ba430e701db8ce77994417159f24/components/agents/streaming-response.tsx',
	},
} satisfies PageMeta
