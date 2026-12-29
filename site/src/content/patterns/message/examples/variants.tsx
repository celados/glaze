import * as stylex from '@stylexjs/stylex'
import { For } from 'solid-js'

import {
	MessageBubble,
	MessageBubbleContent,
	MessageBubbleGroup,
	type MessageBubbleVariant,
} from '~/patterns/agents/message'

const s = stylex.create({ root: { width: '100%', maxWidth: 520 } })

const variants: { variant: MessageBubbleVariant; text: string }[] = [
	{ variant: 'solid', text: 'Solid: the sender’s own messages.' },
	{ variant: 'soft', text: 'Soft: the other side of the conversation.' },
	{ variant: 'tint', text: 'Tint: the brand accent, for a highlighted reply.' },
	{ variant: 'outline', text: 'Outline: a quieter bubble on a busy surface.' },
	{ variant: 'danger', text: 'Danger: a message that failed to send.' },
	{
		variant: 'ghost',
		text: 'Ghost: no surface at all, for long assistant prose that reads like a document.',
	},
]

export default function MessageVariants() {
	return (
		<div {...stylex.props(s.root)}>
			<MessageBubbleGroup spacing="default">
				<For each={variants}>
					{(item, index) => (
						<MessageBubble
							variant={item.variant}
							align={index() === 0 ? 'end' : 'start'}
						>
							<MessageBubbleContent>{item.text}</MessageBubbleContent>
						</MessageBubble>
					)}
				</For>
			</MessageBubbleGroup>
		</div>
	)
}
