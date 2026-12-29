import * as stylex from '@stylexjs/stylex'
import {
	createEffect,
	createMemo,
	createSignal,
	For,
	Show,
	onCleanup,
} from 'solid-js'

import { AgentActivity } from '../../patterns/agents/agent-activity'
import {
	AISidebar,
	type SidebarResource,
} from '../../patterns/agents/ai-sidebar'
import {
	AskUserQuestions,
	type AskUserQuestion,
} from '../../patterns/agents/ask-user-questions'
import { ChatApp } from '../../patterns/agents/chat-app'
import { chatAppStyles } from '../../patterns/agents/chat-app-styles'
import { CodeBlock } from '../../patterns/agents/code-block'
import { FileDiff } from '../../patterns/agents/file-diff'
import { ImageGeneration } from '../../patterns/agents/image-generation'
import {
	Message,
	MessageAvatar,
	MessageContent,
	MessageFooter,
	MessageGroup,
	MessageHeader,
} from '../../patterns/agents/message'
import {
	MessageBubble,
	MessageBubbleContent,
} from '../../patterns/agents/message-bubble'
import { MessageScroller } from '../../patterns/agents/message-scroller'
import { StreamingResponse } from '../../patterns/agents/streaming-response'
import { TodoList, type TodoItem } from '../../patterns/agents/todo-list'
import {
	ToolApproval,
	ToolApprovalCode,
	type ToolApprovalStatus,
} from '../../patterns/agents/tool-approval'
import { ToolResult, ToolResultOutput } from '../../patterns/agents/tool-result'
import {
	Sidebar,
	SidebarContent,
	SidebarGroup,
	SidebarGroupContent,
	SidebarGroupLabel,
	SidebarInset,
	SidebarMenu,
	SidebarMenuButton,
	SidebarMenuItem,
	SidebarTrigger,
} from '../../patterns/blocks/sidebar'
import {
	IconBot,
	IconClock3,
	IconFolderKanban,
	IconMessageSquarePlus,
	IconPaperclip,
	IconSearch,
	IconUser,
	IconWandSparkles,
} from '../../src/components/icons'
import { InputMessage } from '../../src/components/input-message'
import { ThinkingIndicator } from '../../src/components/thinking-indicator'
import { chatPreviewStyles as p } from './chat-app-preview.stylex'
import { ComposerActionsMenu, ComposerModelPicker } from './composer-slots'

// The pending reply sits in the message's own padding.
const thinking = stylex.create({ flush: { paddingBlock: 0, paddingInline: 0 } })

const resources: SidebarResource[] = [
	{
		id: 'release',
		label: 'Release workspace',
		kind: 'project',
		children: [
			{ id: 'checkout', label: 'Checkout audit', kind: 'file' },
			{ id: 'release-notes', label: 'Release notes', kind: 'file' },
			{ id: 'references', label: 'Research sources', kind: 'bookmark' },
		],
	},
	{
		id: 'design',
		label: 'Design system',
		kind: 'folder',
		children: [
			{ id: 'tokens', label: 'Motion tokens', kind: 'file' },
			{ id: 'components', label: 'Component inventory', kind: 'file' },
		],
	},
	{ id: 'archive', label: 'Archived runs', kind: 'folder' },
]

const diffLines = [
	{
		id: 'context-1',
		type: 'context' as const,
		oldLine: 41,
		newLine: 41,
		content: '  const total = subtotal + shipping;',
	},
	{
		id: 'removed-1',
		type: 'removed' as const,
		oldLine: 42,
		content: '  return submitOrder(total);',
	},
	{
		id: 'added-1',
		type: 'added' as const,
		newLine: 42,
		content: '  const result = validateOrder({ total, items });',
	},
	{
		id: 'added-2',
		type: 'added' as const,
		newLine: 43,
		content: '  return result.ok ? submitOrder(total) : result;',
	},
]

const approvalQuestions: AskUserQuestion[] = [
	{
		id: 'release',
		title: 'How should the patch be released?',
		options: [
			{ id: 'focused', title: 'Ship the focused checkout fix' },
			{ id: 'bundle', title: 'Bundle it with the next release' },
		],
		allowOther: true,
		otherPlaceholder: 'Add another release instruction…',
	},
]

const reply =
	'I’ll keep the patch focused, preserve the current checkout layout, and run the same validation path before preparing the release.'

interface AddedMessage {
	id: string
	from: 'user' | 'assistant'
	content: string
	streaming?: boolean
}

function GeneratedPreview() {
	return (
		<svg viewBox="0 0 640 420" aria-hidden="true" {...stylex.attrs(p.s0)}>
			<rect
				width="640"
				height="420"
				fill="currentColor"
				{...stylex.attrs(p.s1)}
			/>
			<rect
				x="64"
				y="52"
				width="512"
				height="316"
				rx="28"
				fill="currentColor"
				{...stylex.attrs(p.s2)}
			/>
			<circle
				cx="320"
				cy="144"
				r="38"
				fill="currentColor"
				{...stylex.attrs(p.s3)}
			/>
			<path
				d="m301 144 13 13 26-29"
				fill="none"
				stroke="white"
				stroke-width="9"
				stroke-linecap="round"
				stroke-linejoin="round"
			/>
			<rect
				x="204"
				y="210"
				width="232"
				height="18"
				rx="9"
				fill="currentColor"
				{...stylex.attrs(p.s4)}
			/>
			<rect
				x="238"
				y="246"
				width="164"
				height="12"
				rx="6"
				fill="currentColor"
				{...stylex.attrs(p.s5)}
			/>
			<rect
				x="248"
				y="298"
				width="144"
				height="34"
				rx="17"
				fill="currentColor"
				{...stylex.attrs(p.s6)}
			/>
		</svg>
	)
}

function AssistantIdentity(props: { label?: string }) {
	return (
		<MessageHeader>
			<span>{props.label ?? 'Agent'}</span>
			<span>Now</span>
		</MessageHeader>
	)
}

function AddedMessageRow(props: { message: AddedMessage }) {
	const assistant = createMemo(() => props.message.from === 'assistant')
	return (
		<Message
			data-message-id={props.message.id}
			from={props.message.from}
			animateIn
		>
			<MessageAvatar>
				<Show when={assistant()} fallback={<IconUser />}>
					<IconBot />
				</Show>
			</MessageAvatar>
			<MessageContent>
				<Show when={assistant()}>
					<AssistantIdentity label="Agent" />
				</Show>
				<MessageBubble variant={assistant() ? 'soft' : 'solid'}>
					<MessageBubbleContent>
						<Show when={assistant()} fallback={props.message.content}>
							<StreamingResponse
								status={props.message.streaming ? 'streaming' : 'complete'}
								showActions={!props.message.streaming}
								copyText={props.message.content}
							>
								{props.message.content}
							</StreamingResponse>
						</Show>
					</MessageBubbleContent>
				</MessageBubble>
				<Show when={!assistant()}>
					<MessageFooter>Sent</MessageFooter>
				</Show>
			</MessageContent>
		</Message>
	)
}
function DeniedTool(props: { status: ToolApprovalStatus }) {
	return (
		<Message from="assistant" animateIn>
			<MessageAvatar placeholder />
			<MessageContent>
				<ToolResult
					tool="terminal.run"
					title="Checkout checks were not run"
					status={props.status === 'denied' ? 'cancelled' : 'error'}
					kind="terminal"
					defaultOpen
					collapseOnComplete={false}
				>
					<ToolResultOutput>
						{props.status === 'denied'
							? 'Permission was not granted. No command was run.'
							: 'The command could not be completed.'}
					</ToolResultOutput>
				</ToolResult>
			</MessageContent>
		</Message>
	)
}

export function ChatAppExample(props: { expanded?: boolean }) {
	const [reduce, setReduce] = createSignal(false)
	createEffect(
		() => true,
		() => {
			const query = matchMedia('(prefers-reduced-motion: reduce)'),
				update = () => setReduce(query.matches)
			update()
			query.addEventListener('change', update)
			return () => query.removeEventListener('change', update)
		},
	)
	const toolTimers: number[] = [],
		chatTimers: number[] = []
	let runId = 0
	const [items, setItems] = createSignal(resources),
		[activeResource, setActiveResource] = createSignal('checkout'),
		[input, setInput] = createSignal(''),
		[model, setModel] = createSignal('balanced'),
		[pending, setPending] = createSignal(false),
		[activeReply, setActiveReply] = createSignal<string | null>(null),
		[messages, setMessages] = createSignal<AddedMessage[]>([]),
		[toolStatus, setToolStatus] = createSignal<ToolApprovalStatus>('pending'),
		[approvalDone, setApprovalDone] = createSignal(false)
	const clearTimers = (timers: number[]) => {
		timers.forEach(clearTimeout)
		timers.length = 0
	}
	onCleanup(() => {
		clearTimers(toolTimers)
		clearTimers(chatTimers)
	})
	const plan = createMemo<TodoItem[]>(() => {
		const status = toolStatus(),
			checksStatus =
				status === 'complete'
					? 'completed'
					: status === 'running'
						? 'in-progress'
						: status === 'denied' || status === 'error'
							? 'cancelled'
							: 'pending'
		return [
			{
				id: 'inspect',
				title: 'Inspect the checkout flow',
				status: 'completed',
			},
			{
				id: 'patch',
				title: 'Prepare the validation patch',
				status: 'completed',
			},
			{ id: 'checks', title: 'Run focused checks', status: checksStatus },
			{
				id: 'review',
				title: 'Collect release approval',
				status: status === 'complete' ? 'in-progress' : 'pending',
			},
		]
	})
	createEffect(
		() => ({ id: activeReply(), reduce: reduce() }),
		(current) => {
			if (!current.id) return
			if (current.reduce) {
				setMessages((list) =>
					list.map((message) =>
						message.id === current.id
							? { ...message, content: reply, streaming: false }
							: message,
					),
				)
				setActiveReply(null)
				return
			}
			const started = performance.now()
			let frame = 0
			const stream = (now: number) => {
				const cursor = Math.min(
						reply.length,
						Math.floor(((now - started) / 1000) * 92),
					),
					content = reply.slice(0, cursor)
				setMessages((list) =>
					list.map((message) =>
						message.id === current.id && message.content !== content
							? { ...message, content }
							: message,
					),
				)
				if (cursor < reply.length) frame = requestAnimationFrame(stream)
				else {
					setMessages((list) =>
						list.map((message) =>
							message.id === current.id
								? { ...message, streaming: false }
								: message,
						),
					)
					setActiveReply(null)
				}
			}
			frame = requestAnimationFrame(stream)
			return () => cancelAnimationFrame(frame)
		},
	)
	const approveTool = () => {
		clearTimers(toolTimers)
		setToolStatus('approving')
		toolTimers.push(
			window.setTimeout(() => setToolStatus('approved'), 450),
			window.setTimeout(() => setToolStatus('running'), 850),
			window.setTimeout(() => setToolStatus('complete'), 1650),
		)
	}
	const submit = (value: string) => {
		if (!value.trim() || pending() || activeReply()) return
		const id = runId++,
			assistantId = `assistant-${id}`
		setMessages((list) => [
			...list,
			{ id: `user-${id}`, from: 'user', content: value },
		])
		setInput('')
		setPending(true)
		chatTimers.push(
			window.setTimeout(
				() => {
					setMessages((list) => [
						...list,
						{
							id: assistantId,
							from: 'assistant',
							content: '',
							streaming: true,
						},
					])
					setPending(false)
					setActiveReply(assistantId)
				},
				reduce() ? 0 : 420,
			),
		)
	}
	const stop = () => {
		clearTimers(chatTimers)
		setPending(false)
		setMessages((list) =>
			list.map((message) =>
				message.streaming ? { ...message, streaming: false } : message,
			),
		)
		setActiveReply(null)
	}
	const busy = () => pending() || activeReply() !== null

	return (
		<ChatApp
			width="17rem"
			styles={[p.shell, props.expanded && p.shellExpanded]}
		>
			<Sidebar styles={chatAppStyles.fillShell}>
				<SidebarContent>
					<SidebarGroup>
						<SidebarGroupContent>
							<SidebarMenu>
								<For
									each={[
										{ label: 'New task', icon: IconMessageSquarePlus },
										{ label: 'Search', icon: IconSearch },
										{ label: 'Runs', icon: IconClock3 },
									]}
								>
									{(action) => (
										<SidebarMenuItem>
											<SidebarMenuButton
												icon={action.icon}
												label={action.label}
											/>
										</SidebarMenuItem>
									)}
								</For>
							</SidebarMenu>
						</SidebarGroupContent>
					</SidebarGroup>

					<SidebarGroup>
						<SidebarGroupLabel>Projects</SidebarGroupLabel>
						<SidebarGroupContent>
							<AISidebar
								items={items()}
								activeId={activeResource()}
								defaultExpandedIds={['release', 'design']}
								onActiveChange={setActiveResource}
								onItemsChange={setItems}
							/>
						</SidebarGroupContent>
					</SidebarGroup>
				</SidebarContent>
			</Sidebar>

			<SidebarInset styles={p.s19}>
				<header {...stylex.attrs(p.s20)}>
					<div {...stylex.attrs(p.s21)}>
						<SidebarTrigger />
						<div {...stylex.attrs(p.s23)}>
							<p {...stylex.attrs(p.s24)}>Checkout release</p>
							<p {...stylex.attrs(p.s25)}>Agent workspace · focused patch</p>
						</div>
					</div>
					<span {...stylex.attrs(p.s26)}>Connected</span>
				</header>

				<MessageScroller
					busy={busy()}
					navigation="rail"
					class={stylex.attrs(p.s27).class}
					viewportClassName={stylex.attrs(p.s28).class}
					contentClassName={stylex.attrs(p.s29).class}
				>
					<MessageGroup spacing="default">
						<Message from="user">
							<MessageAvatar>
								<IconUser />
							</MessageAvatar>
							<MessageContent>
								<MessageHeader>
									<span>You</span>
									<span>10:24</span>
								</MessageHeader>
								<MessageBubble variant="solid">
									<MessageBubbleContent>
										Audit the checkout flow, fix the validation gap, and prepare
										a release-ready patch.
									</MessageBubbleContent>
								</MessageBubble>
							</MessageContent>
						</Message>

						<Message from="assistant">
							<MessageAvatar>
								<IconBot />
							</MessageAvatar>
							<MessageContent class={stylex.attrs(p.s30).class}>
								<MessageHeader>
									<span>Agent</span>
									<span>10:24</span>
								</MessageHeader>
								<AgentActivity
									status="complete"
									duration={6}
									defaultOpen
									collapseOnComplete={false}
									items={[
										{
											id: 'reason',
											type: 'text',
											content:
												'Tracing the checkout submission path and validation boundary.',
										},
										{
											id: 'read',
											type: 'tool',
											action: 'read',
											target: 'checkout/submit.ts',
										},
										{
											id: 'search',
											type: 'search',
											query: 'order validation failures',
											results: [
												{
													id: 'result-1',
													title: 'Agent interface guide',
													domain: 'ui.celados.com',
													url: '/docs/patterns/agent-activity',
												},
											],
										},
									]}
								/>
								<TodoList
									items={plan()}
									title="Release plan"
									collapseOnComplete={false}
								/>
							</MessageContent>
						</Message>

						<Message from="assistant">
							<MessageAvatar placeholder />
							<MessageContent>
								<ToolApproval
									tool="terminal.run"
									title="Run focused checkout checks?"
									description="The agent needs permission to run the validation and accessibility suites."
									status={toolStatus()}
									defaultOpen
									parameters={[
										{
											id: 'command',
											label: 'Command',
											value: (
												<ToolApprovalCode
													code="bun test checkout --coverage"
													language="bash"
												/>
											),
										},
										{ id: 'scope', label: 'Scope', value: 'Current workspace' },
									]}
									onApprove={approveTool}
									onAlwaysAllow={approveTool}
									onDeny={() => {
										clearTimers(toolTimers)
										setToolStatus('denied')
									}}
								/>
							</MessageContent>
						</Message>

						<Show
							when={toolStatus() === 'running' || toolStatus() === 'complete'}
							fallback={
								<Show
									when={toolStatus() === 'denied' || toolStatus() === 'error'}
								>
									<DeniedTool status={toolStatus()} />
								</Show>
							}
						>
							<Message from="assistant" animateIn>
								<MessageAvatar placeholder />
								<MessageContent class={stylex.attrs(p.s30).class}>
									<ToolResult
										tool="terminal.run"
										title={
											toolStatus() === 'running'
												? 'Running checkout checks'
												: 'Checkout checks passed'
										}
										status={toolStatus() === 'running' ? 'running' : 'success'}
										kind="terminal"
										meta={toolStatus() === 'running' ? 'Live' : '2.8s'}
										defaultOpen
										collapseOnComplete={false}
									>
										<ToolResultOutput>
											{toolStatus() === 'running'
												? '✓ validation contract\n… checkout keyboard flow'
												: '✓ validation contract\n✓ checkout keyboard flow\n✓ order submission recovery'}
										</ToolResultOutput>
									</ToolResult>
									<Show when={toolStatus() === 'complete'}>
										<>
											<FileDiff
												file="checkout/submit.ts"
												lines={diffLines}
												status="complete"
												defaultOpen
												collapseOnComplete={false}
											/>
											<CodeBlock
												filename="validation.ts"
												language="typescript"
												code={
													'export function validateOrder(order: Order) {\n  return schema.safeParse(order);\n}'
												}
												lineNumbers
											/>
										</>
									</Show>
								</MessageContent>
							</Message>
						</Show>

						<Show when={toolStatus() === 'complete'}>
							<Message from="assistant" animateIn>
								<MessageAvatar placeholder />
								<MessageContent class={stylex.attrs(p.s30).class}>
									<ImageGeneration
										status="complete"
										prompt="a clear checkout confirmation screen"
										resolution="1280 × 840"
										size="compact"
									>
										<GeneratedPreview />
									</ImageGeneration>
									<MessageBubble
										variant="ghost"
										class={stylex.attrs(p.s31).class}
									>
										<MessageBubbleContent>
											<StreamingResponse
												status="complete"
												copyText="The checkout patch is ready for review."
												sources={[
													{
														id: 'message',
														title: 'Message composition',
														domain: 'ui.celados.com',
														url: '/docs/patterns/message',
													},
													{
														id: 'diff',
														title: 'File Diff',
														domain: 'ui.celados.com',
														url: '/docs/patterns/file-diff',
													},
													{
														id: 'approval',
														title: 'Tool Approval',
														domain: 'ui.celados.com',
														url: '/docs/patterns/tool-approval',
													},
												]}
											>
												<p>The checkout patch is ready for review.</p>
												<ul>
													<li>Validation now runs before submission.</li>
													<li>Failure output stays inside the current flow.</li>
													<li>
														Focused checks pass without changing the layout.
													</li>
												</ul>
											</StreamingResponse>
										</MessageBubbleContent>
									</MessageBubble>
								</MessageContent>
							</Message>
						</Show>

						<Show when={toolStatus() === 'complete'}>
							<Message from="assistant" animateIn>
								<MessageAvatar placeholder />
								<MessageContent>
									<Show
										when={!approvalDone()}
										fallback={<p>Release direction sent to the agent.</p>}
									>
										<AskUserQuestions
											questions={approvalQuestions}
											onComplete={() => setApprovalDone(true)}
										/>
									</Show>
								</MessageContent>
							</Message>
						</Show>

						<For each={messages()} keyed={(message) => message.id}>
							{(message) => <AddedMessageRow message={message()} />}
						</For>

						<Show when={pending()}>
							<Message from="assistant" animateIn>
								<MessageAvatar>
									<IconBot />
								</MessageAvatar>
								<MessageContent>
									<ThinkingIndicator
										words={['Reviewing your direction']}
										showIcon={false}
										styles={thinking.flush}
									/>
								</MessageContent>
							</Message>
						</Show>
					</MessageGroup>
				</MessageScroller>

				<div {...stylex.attrs(p.s32)}>
					<div {...stylex.attrs(p.s33)}>
						<InputMessage
							value={input()}
							onValueChange={setInput}
							status={busy() ? 'streaming' : 'idle'}
							onStop={stop}
							onSend={(message) => submit(message.text)}
							minRows={1}
							maxRows={4}
							placeholder="Ask the agent to continue…"
							leftSlot={
								<ComposerActionsMenu
									actions={[
										{
											value: 'attach',
											label: 'Attach file',
											icon: IconPaperclip,
										},
										{
											value: 'project',
											label: 'Add project context',
											icon: IconFolderKanban,
										},
										{
											value: 'skill',
											label: 'Use a skill',
											icon: IconWandSparkles,
										},
									]}
									onAction={() => {}}
								/>
							}
							rightSlot={
								<ComposerModelPicker
									models={[
										{ value: 'balanced', label: 'Balanced' },
										{ value: 'fast', label: 'Fast' },
										{ value: 'deep', label: 'Deep reasoning' },
									]}
									value={model()}
									onValueChange={setModel}
								/>
							}
						/>
					</div>
				</div>
			</SidebarInset>
		</ChatApp>
	)
}
