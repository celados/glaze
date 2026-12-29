import * as stylex from '@stylexjs/stylex'
import { createEffect, createSignal, Show } from 'solid-js'

import {
	DefaultMessageAvatar,
	Message,
	MessageAvatar,
	MessageBubble,
	MessageBubbleContent,
	MessageContent,
	MessageFooter,
	MessageGroup,
	MessageHeader,
	MessageTyping,
} from '~/patterns/agents/message'

const s = stylex.create({
	root: { width: '100%', maxWidth: 520, minHeight: 300 },
})

const reply = 'Absolutely. I’ll keep it concise and lead with what changed.'

// A scripted turn: the assistant types, then its reply streams in and a
// follow-up from the same sender joins the group without a second avatar. The
// frame's Replay (`replay: true`) mounts this afresh.
export default function MessageConversation() {
	const [step, setStep] = createSignal(0)
	const [cursor, setCursor] = createSignal(0)
	createEffect(step, (value) => {
		if (value >= 3) return
		const timer = setTimeout(() => setStep(value + 1), value === 1 ? 900 : 700)
		return () => clearTimeout(timer)
	})
	createEffect(
		() => step() >= 2 && cursor(),
		(value) => {
			if (value === false || value >= reply.length) return
			const timer = setTimeout(() => setCursor(value + 3), 24)
			return () => clearTimeout(timer)
		},
	)
	return (
		<div {...stylex.attrs(s.root)}>
			<MessageGroup spacing="default">
				<Message from="user">
					<DefaultMessageAvatar from="user" />
					<MessageContent>
						<MessageHeader>
							<span>You</span>
							<span>Now</span>
						</MessageHeader>
						<MessageBubble variant="solid">
							<MessageBubbleContent>
								Can you turn these notes into a launch update?
							</MessageBubbleContent>
						</MessageBubble>
						<MessageFooter>Delivered</MessageFooter>
					</MessageContent>
				</Message>
				<Show when={step() >= 1}>
					<Message from="assistant" animateIn>
						<DefaultMessageAvatar from="assistant" />
						<MessageContent>
							<MessageHeader>
								<span>Assistant</span>
								<span>{step() >= 2 ? 'Just now' : 'Responding'}</span>
							</MessageHeader>
							<MessageBubble variant="soft" animateIn>
								<MessageBubbleContent>
									<Show when={step() >= 2} fallback={<MessageTyping />}>
										{reply.slice(0, cursor())}
									</Show>
								</MessageBubbleContent>
							</MessageBubble>
						</MessageContent>
					</Message>
				</Show>
				<Show when={step() >= 3}>
					<Message from="assistant" animateIn>
						<MessageAvatar placeholder />
						<MessageContent>
							<MessageBubble variant="soft" animateIn>
								<MessageBubbleContent>
									Should the tone be technical or customer-facing?
								</MessageBubbleContent>
							</MessageBubble>
						</MessageContent>
					</Message>
				</Show>
			</MessageGroup>
		</div>
	)
}
