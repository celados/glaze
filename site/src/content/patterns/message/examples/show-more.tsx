import * as stylex from '@stylexjs/stylex'

import {
	DefaultMessageAvatar,
	Message,
	MessageBubble,
	MessageBubbleCollapsible,
	MessageBubbleContent,
	MessageContent,
	MessageHeader,
} from '~/patterns/agents/message'

const s = stylex.create({ root: { width: '100%', maxWidth: 520 } })

export default function MessageShowMore() {
	return (
		<div {...stylex.attrs(s.root)}>
			<Message from="assistant">
				<DefaultMessageAvatar from="assistant" />
				<MessageContent>
					<MessageHeader>
						<span>Assistant</span>
						<span>Summary</span>
					</MessageHeader>
					<MessageBubble variant="soft">
						<MessageBubbleContent>
							<MessageBubbleCollapsible collapsedLines={3}>
								<p>The release is ready for a focused rollout.</p>
								<p>
									I would keep advanced workflow controls out of this version.
									They add configuration without improving the first-run
									experience.
								</p>
								<p>Before publishing, run the accessibility suite once more.</p>
							</MessageBubbleCollapsible>
						</MessageBubbleContent>
					</MessageBubble>
				</MessageContent>
			</Message>
		</div>
	)
}
