import {
	IconClock3,
	IconMessageSquarePlus,
	IconSearch,
} from '@celados/glaze/icons'
import { InputMessage } from '@celados/glaze/input-message'
import { colors } from '@celados/glaze/tokens.stylex'
import * as stylex from '@stylexjs/stylex'
import { createSignal, For, onCleanup, Show } from 'solid-js'

import { ChatApp } from '~/patterns/agents/chat-app'
import {
	Message,
	MessageContent,
	MessageGroup,
	MessageHeader,
} from '~/patterns/agents/message'
import {
	MessageBubble,
	MessageBubbleContent,
} from '~/patterns/agents/message-bubble'
import { MessageScroller } from '~/patterns/agents/message-scroller'
import { StreamingResponse } from '~/patterns/agents/streaming-response'
import {
	Sidebar,
	SidebarContent,
	SidebarGroup,
	SidebarGroupContent,
	SidebarInset,
	SidebarMenu,
	SidebarMenuButton,
	SidebarMenuItem,
	SidebarTrigger,
} from '~/patterns/blocks/sidebar'

const s = stylex.create({
	shell: { height: 520 },
	sidebar: { height: '100%' },
	inset: { minHeight: 0, backgroundColor: colors.background },
	header: {
		display: 'flex',
		height: 52,
		flexShrink: 0,
		alignItems: 'center',
		gap: 10,
		borderBottomWidth: 1,
		borderBottomStyle: 'solid',
		borderBottomColor: colors.border,
		paddingInline: 12,
	},
	title: { margin: 0, fontSize: 14, fontWeight: 500, color: colors.foreground },
	scroller: { flex: 1, minHeight: 0 },
	viewport: { padding: 16 },
	content: { marginInline: 'auto', width: '100%', maxWidth: 640 },
	composer: {
		flexShrink: 0,
		borderTopWidth: 1,
		borderTopStyle: 'solid',
		borderTopColor: colors.border,
		padding: 12,
	},
})

type Turn = { id: number; from: 'user' | 'assistant'; text: string }

const reply =
	'Done. The release notes now lead with the checkout fix, and the migration steps moved to the end.'

export default function ChatAppBasic() {
	const [turns, setTurns] = createSignal<Turn[]>([
		{ id: 0, from: 'user', text: 'Draft the release notes for 2.4.' },
		{
			id: 1,
			from: 'assistant',
			text: 'Here is a first draft: three fixes, one new setting and the migration steps.',
		},
	])
	const [streaming, setStreaming] = createSignal(false)
	let next = 2,
		frame = 0
	// Only the browser ever requests a frame: the server disposes this owner
	// after its render, where cancelAnimationFrame does not exist.
	onCleanup(() => {
		if (frame) cancelAnimationFrame(frame)
	})

	const send = (text: string) => {
		const id = next
		next += 2
		setTurns((list) => [
			...list,
			{ id, from: 'user', text },
			{ id: id + 1, from: 'assistant', text: '' },
		])
		setStreaming(true)
		const started = performance.now()
		const step = (now: number) => {
			const shown = reply.slice(0, Math.floor((now - started) / 12))
			setTurns((list) =>
				list.map((turn) =>
					turn.id === id + 1 ? { ...turn, text: shown } : turn,
				),
			)
			if (shown.length < reply.length) frame = requestAnimationFrame(step)
			else setStreaming(false)
		}
		frame = requestAnimationFrame(step)
	}

	return (
		<ChatApp styles={s.shell}>
			<Sidebar styles={s.sidebar}>
				<SidebarContent>
					<SidebarGroup>
						<SidebarGroupContent>
							<SidebarMenu>
								<SidebarMenuItem>
									<SidebarMenuButton
										icon={IconMessageSquarePlus}
										label="New chat"
									/>
								</SidebarMenuItem>
								<SidebarMenuItem>
									<SidebarMenuButton icon={IconSearch} label="Search" />
								</SidebarMenuItem>
								<SidebarMenuItem>
									<SidebarMenuButton icon={IconClock3} label="History" />
								</SidebarMenuItem>
							</SidebarMenu>
						</SidebarGroupContent>
					</SidebarGroup>
				</SidebarContent>
			</Sidebar>
			<SidebarInset styles={s.inset}>
				<header {...stylex.props(s.header)}>
					<SidebarTrigger />
					<p {...stylex.props(s.title)}>Release notes</p>
				</header>
				<MessageScroller
					busy={streaming()}
					navigation="rail"
					partStyles={{
						root: s.scroller,
						viewport: s.viewport,
						content: s.content,
					}}
				>
					<MessageGroup>
						<For each={turns()} keyed={(turn) => turn.id}>
							{(turn) => (
								<Message from={turn().from} animateIn={turn().id > 1}>
									<MessageContent>
										<MessageHeader>
											<span>{turn().from === 'user' ? 'You' : 'Agent'}</span>
										</MessageHeader>
										<MessageBubble
											variant={turn().from === 'user' ? 'solid' : 'ghost'}
										>
											<MessageBubbleContent>
												<Show
													when={turn().from === 'assistant'}
													fallback={turn().text}
												>
													<StreamingResponse
														status={
															streaming() && turn().id === next - 1
																? 'streaming'
																: 'complete'
														}
													>
														{turn().text}
													</StreamingResponse>
												</Show>
											</MessageBubbleContent>
										</MessageBubble>
									</MessageContent>
								</Message>
							)}
						</For>
					</MessageGroup>
				</MessageScroller>
				<div {...stylex.props(s.composer)}>
					<InputMessage
						placeholder="Ask the agent…"
						minRows={1}
						maxRows={4}
						status={streaming() ? 'streaming' : 'idle'}
						onStop={() => {
							cancelAnimationFrame(frame)
							setStreaming(false)
						}}
						onSend={(message) => send(message.text)}
					/>
				</div>
			</SidebarInset>
		</ChatApp>
	)
}
