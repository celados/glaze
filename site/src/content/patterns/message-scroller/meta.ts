import type { PageMeta } from '../../types'

export default {
	title: 'Message Scroller',
	description:
		'The scroll container of a chat transcript: it follows streamed output, stops following when you scroll up, and offers a jump back.',
	group: 'pattern-agents',
	upstream: {
		name: 'beUI',
		href: 'https://github.com/starc007/ui-components/tree/efbd54a98000ba430e701db8ce77994417159f24/components/agents/message-scroller.tsx',
	},
} satisfies PageMeta
