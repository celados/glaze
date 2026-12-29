import * as stylex from '@stylexjs/stylex'
import { createEffect, createSignal, For, onCleanup, Show } from 'solid-js'

import { agentStyles as s } from '../../patterns/agents/agents-styles'
import {
	DefaultMessageAvatar,
	Message,
	MessageAvatar,
	MessageBubble,
	MessageBubbleCollapsible,
	MessageBubbleContent,
	MessageContent,
	MessageFooter,
	MessageGroup,
	MessageHeader,
	MessageTyping,
	type MessageBubbleVariant,
	type MessageFrom,
} from '../../patterns/agents/message'
import { MessageScroller } from '../../patterns/agents/message-scroller'
import { InputMessage } from '../../src/components/input-message'
import { ReplayButton } from './replay-button'

// Message, MessageBubble and the chat around them (patterns/agents), restored
// from 0b602f58^ stories/previews/agents-chat-preview.tsx.

const preview = stylex.create({
	column: {
		display: 'flex',
		height: 410,
		width: '100%',
		maxWidth: 576,
		flexDirection: 'column',
		justifyContent: 'center',
		paddingInline: 12,
	},
	replayRow: {
		display: 'flex',
		height: 44,
		alignItems: 'flex-end',
		justifyContent: 'center',
	},
	top: {
		display: 'flex',
		height: 410,
		width: '100%',
		maxWidth: 576,
		alignItems: 'flex-start',
		paddingInline: 12,
		paddingTop: 56,
	},
})

export type ChatPreviewMessage = {
	id: string
	from: MessageFrom
	content: string
	streaming?: boolean
	animateIn?: boolean
}

export type ChatPreviewProps = {
	initialMessages?: ChatPreviewMessage[]
	reply?: string | ((prompt: string) => string)
	showAvatars?: boolean
	showMetadata?: boolean
	assistantVariant?: MessageBubbleVariant
	userVariant?: MessageBubbleVariant
	placeholder?: string
}

const defaultMessages: ChatPreviewMessage[] = [
	{
		id: 'welcome-question',
		from: 'user',
		content: 'What should we include in the first release?',
	},
	{
		id: 'welcome-answer',
		from: 'assistant',
		content: 'Start with the smallest workflow that still feels complete.',
	},
]

const defaultReply =
	'I’d include composing a prompt, following a streamed answer, recovering from an error, and returning to the latest response without losing the reader’s place.'
const charactersPerSecond = 96
const streamDelay = 140

export function ChatPreview(props: ChatPreviewProps) {
	let replyTimer: number | undefined
	let streamFrame: number | undefined
	const nextId = { value: 0 }
	const [messages, setMessages] = createSignal<ChatPreviewMessage[]>(
		(props.initialMessages ?? defaultMessages).map((message) => ({
			...message,
			animateIn: false,
		})),
	)
	const [pending, setPending] = createSignal(false)
	const [activeReply, setActiveReply] = createSignal<{
		id: string
		content: string
	} | null>(null)
	const loading = () => pending() || activeReply() !== null
	const reduced = matchMedia('(prefers-reduced-motion: reduce)')
	onCleanup(() => {
		window.clearTimeout(replyTimer)
		if (streamFrame !== undefined) cancelAnimationFrame(streamFrame)
	})

	const finish = (id: string, content?: string) =>
		setMessages((current) =>
			current.map((message) =>
				message.id === id
					? {
							...message,
							content: content ?? message.content,
							streaming: false,
						}
					: message,
			),
		)

	createEffect(
		() => activeReply(),
		(reply) => {
			if (!reply) {
				if (streamFrame !== undefined) cancelAnimationFrame(streamFrame)
				return
			}
			if (reduced.matches) {
				finish(reply.id, reply.content)
				setActiveReply(null)
				return
			}
			const startedAt = performance.now() + streamDelay
			const stream = (now: number) => {
				const cursor = Math.min(
					reply.content.length,
					Math.floor(
						(Math.max(0, now - startedAt) / 1000) * charactersPerSecond,
					),
				)
				const content = reply.content.slice(0, cursor)
				setMessages((current) =>
					current.map((message) =>
						message.id === reply.id && message.content !== content
							? { ...message, content }
							: message,
					),
				)
				if (cursor < reply.content.length)
					streamFrame = requestAnimationFrame(stream)
				else {
					finish(reply.id)
					setActiveReply(null)
				}
			}
			streamFrame = requestAnimationFrame(stream)
		},
	)

	const submit = (prompt: string) => {
		if (loading()) return
		const run = nextId.value++
		const response =
			typeof props.reply === 'function'
				? props.reply(prompt)
				: (props.reply ?? defaultReply)
		setMessages((current) => [
			...current,
			{
				id: `sent-user-${run}`,
				from: 'user',
				content: prompt,
				animateIn: true,
			},
		])
		setPending(true)
		replyTimer = window.setTimeout(
			() => {
				const assistantId = `sent-assistant-${run}`
				setMessages((current) => [
					...current,
					{
						id: assistantId,
						from: 'assistant',
						content: '',
						animateIn: true,
						streaming: true,
					},
				])
				setPending(false)
				setActiveReply({ id: assistantId, content: response })
			},
			reduced.matches ? 0 : 420,
		)
	}
	const stop = () => {
		window.clearTimeout(replyTimer)
		setPending(false)
		if (streamFrame !== undefined) cancelAnimationFrame(streamFrame)
		setMessages((current) =>
			current.map((message) =>
				message.streaming ? { ...message, streaming: false } : message,
			),
		)
		setActiveReply(null)
	}

	return (
		<div {...stylex.attrs(s.chatShell)} data-testid="agents-chat-preview">
			<MessageScroller
				busy={loading()}
				class={stylex.attrs(s.chatScroller).class}
				viewportClassName={stylex.attrs(s.chatViewport).class}
				contentClassName={stylex.attrs(s.chatContent).class}
			>
				<MessageGroup spacing="default">
					<For each={messages()} keyed={(message) => message.id}>
						{(message) => (
							<Message
								id={message().id}
								from={message().from}
								animateIn={message().from === 'user' && message().animateIn}
							>
								<Show when={props.showAvatars}>
									<DefaultMessageAvatar from={message().from} />
								</Show>
								<MessageContent>
									<Show when={props.showMetadata}>
										<MessageHeader>
											<span>
												{message().from === 'user' ? 'You' : 'Assistant'}
											</span>
											<span>{message().streaming ? 'Responding' : 'Now'}</span>
										</MessageHeader>
									</Show>
									<MessageBubble
										variant={
											message().from === 'user'
												? (props.userVariant ?? 'solid')
												: (props.assistantVariant ?? 'soft')
										}
										animateIn={false}
									>
										<MessageBubbleContent>
											{message().content || <MessageTyping />}
										</MessageBubbleContent>
									</MessageBubble>
									<Show when={props.showMetadata && message().from === 'user'}>
										<MessageFooter>Sent</MessageFooter>
									</Show>
								</MessageContent>
							</Message>
						)}
					</For>
					<Show when={pending()}>
						<Message id="pending-assistant" from="assistant">
							<Show when={props.showAvatars}>
								<DefaultMessageAvatar from="assistant" />
							</Show>
							<MessageContent>
								<MessageTyping label="Preparing response" />
							</MessageContent>
						</Message>
					</Show>
				</MessageGroup>
			</MessageScroller>
			<div {...stylex.attrs(s.chatInputBar)}>
				<InputMessage
					minRows={1}
					// Allow a short multiline message before the composer needs its own scrollbar.
					maxRows={4}
					status={loading() ? 'streaming' : 'idle'}
					onSend={(message) => submit(message.text)}
					onStop={stop}
					placeholder={props.placeholder ?? 'Send a message…'}
				/>
			</div>
		</div>
	)
}

export function MessageBubbleAvatarsPreview() {
	let timer: number | undefined
	const [run, setRun] = createSignal(0)
	const [step, setStep] = createSignal(0)
	onCleanup(() => window.clearTimeout(timer))
	createEffect(
		() => ({ run: run(), step: step() }),
		(value) => {
			window.clearTimeout(timer)
			if (value.step >= 2) return
			timer = window.setTimeout(
				() => setStep(value.step + 1),
				value.step === 0 ? 650 : 900,
			)
		},
	)
	return (
		<div
			data-testid="agents-message-bubble-avatars-preview"
			{...stylex.attrs(preview.column)}
		>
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
					<Message from="assistant">
						<DefaultMessageAvatar from="assistant" />
						<MessageContent>
							<MessageHeader>
								<span>Assistant</span>
								<span>Just now</span>
							</MessageHeader>
							<MessageBubble variant="soft">
								<MessageBubbleContent>
									Absolutely. I’ll keep it concise and lead with what changed.
								</MessageBubbleContent>
							</MessageBubble>
						</MessageContent>
					</Message>
				</Show>
				<Show when={step() >= 2}>
					<Message from="assistant">
						<MessageAvatar placeholder />
						<MessageContent>
							<MessageBubble variant="soft">
								<MessageBubbleContent>
									Do you want the tone to feel more technical or more
									customer-facing?
								</MessageBubbleContent>
							</MessageBubble>
						</MessageContent>
					</Message>
				</Show>
			</MessageGroup>
			<div {...stylex.attrs(preview.replayRow)}>
				<ReplayButton
					inline
					onClick={() => {
						setStep(0)
						setRun(run() + 1)
					}}
				/>
			</div>
		</div>
	)
}

export function MessageBubbleCollapsiblePreview() {
	const [open, setOpen] = createSignal(false)
	return (
		<div
			data-testid="agents-message-bubble-collapsible-preview"
			{...stylex.attrs(preview.top)}
		>
			<Message from="assistant">
				<DefaultMessageAvatar from="assistant" />
				<MessageContent>
					<MessageHeader>
						<span>Assistant</span>
						<span>Summary</span>
					</MessageHeader>
					<MessageBubble variant="soft" animateIn={false}>
						<MessageBubbleContent>
							<MessageBubbleCollapsible
								open={open()}
								onOpenChange={setOpen}
								collapsedLines={4}
							>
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
