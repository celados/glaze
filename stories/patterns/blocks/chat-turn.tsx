import type { Accessor } from 'solid-js'

import * as stylex from '@stylexjs/stylex'
import { createSignal, For, onCleanup, Show } from 'solid-js'

import {
	AskUserQuestions,
	type AskUserAnswers,
	type AskUserQuestion,
} from '../../../patterns/agents/ask-user-questions'
import { Button } from '../../../src/components/button'
import { ChatMessage } from '../../../src/components/chat-message'
import {
	IconBrain,
	IconCheck,
	IconGlobe,
	IconPlus,
	IconSearch,
} from '../../../src/components/icons'
import {
	InputMessage,
	type QueuedMessage,
} from '../../../src/components/input-message'
import {
	ScrollArea,
	ScrollAreaContent,
	ScrollAreaScrollbar,
	ScrollAreaViewport,
} from '../../../src/components/scroll-area'
import { ThinkingIndicator } from '../../../src/components/thinking-indicator'
import {
	ThinkingStep,
	ThinkingSteps,
	ThinkingStepsContent,
	ThinkingStepsHeader,
	ThinkingStepSource,
	ThinkingStepSources,
} from '../../../src/components/thinking-steps'
import {
	Tooltip,
	TooltipContent,
	TooltipTrigger,
} from '../../../src/components/tooltip'
import { DemoColumn } from '../../previews/demo-column'

// A whole agent turn composed from the Fluid chat primitives, none of them
// extended for it: the composer (InputMessage) sends, queues while the agent
// streams and stops it; the transcript is ChatMessage entries in a ScrollArea
// that follows the newest one; the agent's work shows as ThinkingSteps, a
// pending reply as ThinkingIndicator, and a question the agent needs answered
// as AskUserQuestions (patterns/agents) inline in the transcript. The "agent"
// is a script: what a real one streams arrives here on timers. Restored from
// 0b602f58^ stories/patterns/blocks/chat-turn.tsx.

const s = stylex.create({
	frame: {
		width: 560,
		height: 640,
		display: 'flex',
		flexDirection: 'column',
		gap: 12,
	},
	scroll: { flex: 1, minHeight: 0 },
	viewport: { height: '100%' },
	transcript: {
		display: 'flex',
		flexDirection: 'column',
		gap: 16,
		paddingBlock: 8,
	},
	block: { alignSelf: 'stretch' },
	flush: { paddingBlock: 0, paddingInline: 0 },
})

const steps = [
	{ icon: IconSearch, label: 'Searching the changelog' },
	{ icon: IconGlobe, label: 'Reading release notes' },
	{ icon: IconBrain, label: 'Drafting the summary' },
	{ icon: IconCheck, label: 'Done' },
] as const

const clarify: AskUserQuestion[] = [
	{
		id: 'audience',
		title: 'Who is the summary for?',
		options: [
			{ id: 'team', title: 'The team', description: 'Every change' },
			{ id: 'users', title: 'Users', description: 'Visible changes only' },
		],
		allowOther: true,
	},
]

type Item =
	| { id: number; kind: 'user'; text: string; files: File[] }
	| { id: number; kind: 'steps'; fired: Accessor<number> }
	| { id: number; kind: 'pending' }
	| { id: number; kind: 'assistant'; text: Accessor<string> }
	| { id: number; kind: 'ask'; done: Accessor<boolean> }

const sleep = (ms: number, run: () => boolean) =>
	new Promise<boolean>((resolve) => setTimeout(() => resolve(run()), ms))

export function ChatTurnPattern() {
	let nextId = 0
	const [items, setItems] = createSignal<Item[]>([])
	const [files, setFiles] = createSignal<File[]>([])
	const [queue, setQueue] = createSignal<QueuedMessage[]>([])
	const [streaming, setStreaming] = createSignal(false)
	// A new run (or Stop) invalidates the script's pending steps.
	let run = 0
	let disposed = false
	onCleanup(() => {
		disposed = true
		run++
	})

	const push = (item: Item) => setItems((list) => [...list, item])
	const drop = (id: number) =>
		setItems((list) => list.filter((item) => item.id !== id))

	/** Streams `text` into a new assistant message, a few characters a tick. */
	const stream = async (text: string, live: () => boolean) => {
		const [shown, setShown] = createSignal('')
		push({ id: nextId++, kind: 'assistant', text: shown })
		for (let at = 0; at < text.length; at += 3) {
			if (!(await sleep(24, live))) return false
			setShown(text.slice(0, at + 3))
		}
		return true
	}

	const respond = async (prompt: string, first: boolean) => {
		const mine = ++run
		const live = () => !disposed && run === mine
		setStreaming(true)
		if (first) {
			const [fired, setFired] = createSignal(0)
			push({ id: nextId++, kind: 'steps', fired })
			for (const delay of [500, 900, 900, 600]) {
				if (!(await sleep(delay, live))) return
				setFired((count) => count + 1)
			}
			if (
				!(await stream(
					'Three releases since last month. Before I write it up:',
					live,
				))
			)
				return
			const [done, setDone] = createSignal(false)
			push({ id: nextId++, kind: 'ask', done })
			withdraw = () => setDone(true)
			answer = (text) => {
				setDone(true)
				answer = withdraw = undefined
				push({ id: nextId++, kind: 'user', text, files: [] })
				void respond(text, false)
			}
			// The turn is not over while the agent waits for the answer: the
			// composer keeps queueing until the reply has streamed.
			return
		}
		const pending = nextId++
		push({ id: pending, kind: 'pending' })
		if (!(await sleep(1400, live))) return drop(pending)
		drop(pending)
		if (
			!(await stream(
				`Here is the summary for “${prompt.slice(0, 60)}”: tokens moved to theme bundles, the chat primitives landed, and the docs follow FF's pages.`,
				live,
			))
		)
			return
		setStreaming(false)
	}
	let answer: ((text: string) => void) | undefined
	// Stop withdraws a question still waiting, so it cannot resume the turn.
	let withdraw: (() => void) | undefined

	const send = (text: string, sent: File[]) => {
		push({ id: nextId++, kind: 'user', text, files: sent })
		setFiles([])
		void respond(
			text,
			items().every((item) => item.kind !== 'steps'),
		)
	}

	const label = (answers: AskUserAnswers) => {
		const picked = answers.audience
		if (!picked) return 'Skip it'
		if (picked.otherText) return picked.otherText
		const option = clarify[0]!.options!.find(
			(entry) => entry.id === picked.selectedIds[0],
		)
		return option?.title ?? 'The team'
	}

	const status = (fired: number, index: number) =>
		fired >= steps.length || fired > index + 1
			? 'complete'
			: fired === index + 1 || (index === 0 && fired === 0)
				? 'active'
				: 'pending'

	// Each item is immutable once pushed; what changes lives in its accessors.
	const renderItem = (item: Item) => {
		switch (item.kind) {
			case 'user':
				return (
					<ChatMessage from="user" files={item.files}>
						{item.text}
					</ChatMessage>
				)
			case 'pending':
				return (
					<ChatMessage from="assistant">
						<ThinkingIndicator showIcon={false} styles={s.flush} />
					</ChatMessage>
				)
			case 'assistant':
				return <ChatMessage from="assistant">{item.text()}</ChatMessage>
			case 'ask':
				return (
					<Show when={!item.done()}>
						<div {...stylex.props(s.block)}>
							<AskUserQuestions
								questions={clarify}
								onComplete={(answers) => answer?.(label(answers))}
							/>
						</div>
					</Show>
				)
			case 'steps':
				return (
					<div {...stylex.props(s.block)}>
						<DemoColumn width={320}>
							<ThinkingSteps>
								<ThinkingStepsHeader />
								<ThinkingStepsContent>
									<For each={steps}>
										{(step, index) => (
											<ThinkingStep
												icon={step.icon}
												label={step.label}
												status={status(item.fired(), index())}
												isLast={
													index() === steps.length - 1 ||
													item.fired() <= index() + 1
												}
											>
												<Show when={index() === 0 && item.fired() > 1}>
													<ThinkingStepSources>
														<ThinkingStepSource delay={0.05}>
															github.com
														</ThinkingStepSource>
														<ThinkingStepSource delay={0.1}>
															npm.celados.com
														</ThinkingStepSource>
													</ThinkingStepSources>
												</Show>
											</ThinkingStep>
										)}
									</For>
								</ThinkingStepsContent>
							</ThinkingSteps>
						</DemoColumn>
					</div>
				)
		}
	}

	return (
		<div {...stylex.props(s.frame)}>
			<ScrollArea stickToEnd styles={s.scroll}>
				<ScrollAreaViewport aria-label="Transcript" styles={s.viewport}>
					<ScrollAreaContent>
						<div {...stylex.props(s.transcript)}>
							<For each={items()}>{(item) => renderItem(item)}</For>
						</div>
					</ScrollAreaContent>
				</ScrollAreaViewport>
				<ScrollAreaScrollbar orientation="vertical" />
			</ScrollArea>
			<InputMessage
				placeholder="Ask the agent…"
				files={files()}
				onFilesChange={(next) => setFiles(next)}
				status={streaming() ? 'streaming' : 'idle'}
				onStop={() => {
					run++
					withdraw?.()
					answer = withdraw = undefined
					setItems((list) => list.filter((item) => item.kind !== 'pending'))
					setStreaming(false)
				}}
				queue={queue()}
				onQueueChange={(next) => setQueue(next)}
				onSend={(message) => send(message.text, message.files)}
				placeholderSuggestion="Summarize what shipped since last month"
				leftSlot={(context) => (
					<Tooltip>
						<TooltipTrigger
							render={(trigger) => (
								<Button
									{...trigger}
									aria-label="Attach files"
									variant="ghost"
									size="compact"
									leadingIcon={IconPlus}
									onClick={() => context.openFilePicker()}
								/>
							)}
						/>
						<TooltipContent side="top">Attach</TooltipContent>
					</Tooltip>
				)}
			/>
		</div>
	)
}
