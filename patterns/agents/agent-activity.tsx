import type { JSX } from '@solidjs/web'

import { IconChevronDown } from '@celados/glaze/icons'
import { motion } from '@celados/glaze/motion'
import {
	createScrollAreaController,
	ScrollArea,
	ScrollAreaContent,
	ScrollAreaScrollbar,
	ScrollAreaViewport,
} from '@celados/glaze/scroll-area'
import { ThinkingIndicator } from '@celados/glaze/thinking-indicator'
import * as stylex from '@stylexjs/stylex'
import {
	Collapsible,
	CollapsiblePanel,
	CollapsibleTrigger,
} from '@ui-sdk/solid/collapsible'
import {
	createEffect,
	createMemo,
	createSignal,
	createUniqueId,
	For,
	onCleanup,
	Show,
	untrack,
} from 'solid-js'

import type {
	AgentActivityContentType,
	AgentActivityItem,
	AgentActivityProps,
} from './agent-activity-types'

import { ActivityRow } from './activity-row'
import {
	attachActivityChevron,
	attachActivityRows,
	attachActivityStream,
} from './activity.motion'
import { activityStyles as s } from './agent-activity-styles'
import { agentStyles } from './agents-styles'
export type * from './agent-activity-types'

function ActivityChevron(props: { open: boolean }) {
	let open = untrack(() => props.open)
	let controller: { sync: () => void } | undefined
	const attach = motion<HTMLSpanElement>((element) =>
		attachActivityChevron(element, {
			open: () => open,
			onController: (next) => {
				controller = next
			},
		}),
	)
	createEffect(
		() => props.open,
		(current) => {
			open = current
			controller?.sync()
		},
	)
	return (
		<span ref={attach} aria-hidden="true" {...stylex.attrs(s.chevron)}>
			<IconChevronDown size={14} />
		</span>
	)
}
function formatDuration(duration: number) {
	const seconds = Math.max(0, Math.round(duration))
	if (seconds < 60) return `${seconds}s`
	const minutes = Math.floor(seconds / 60),
		remainder = seconds % 60
	return remainder === 0 ? `${minutes}m` : `${minutes}m ${remainder}s`
}
function contentType(items: AgentActivityItem[]): AgentActivityContentType {
	const first = items[0]?.type
	return first && items.every((item) => item.type === first) ? first : 'mixed'
}
function activeLabel(type: AgentActivityContentType) {
	if (type === 'search') return 'Searching the web…'
	if (type === 'tool') return 'Running tools…'
	if (type === 'trace') return 'Working through the run…'
	if (type === 'mixed') return 'Working through it…'
	return 'Thinking…'
}
function summary(
	type: AgentActivityContentType,
	items: AgentActivityItem[],
	duration: number,
): JSX.Element {
	if (type === 'step' || type === 'text')
		return (
			<>
				Thought for{' '}
				<span {...stylex.attrs(s.numeric)}>{formatDuration(duration)}</span>
			</>
		)
	if (type === 'search') return 'Searched the web'
	if (type === 'tool')
		return `Ran ${items.length} ${items.length === 1 ? 'tool' : 'tools'}`
	if (type === 'trace') {
		const messages = items.filter(
			(item) =>
				item.type === 'trace' &&
				(item.kind === 'thinking' || item.kind === 'message'),
		).length
		const tools = items.length - messages
		return `${tools} ${tools === 1 ? 'tool call' : 'tool calls'}, ${messages} ${messages === 1 ? 'message' : 'messages'}`
	}
	return `Completed ${items.length} ${items.length === 1 ? 'step' : 'steps'}`
}

/**
 * An agent run's activity as it streams: reasoning text, steps, searches,
 * tool calls or a trace, one row per item. While it works a status line leads
 * and the newest rows glide up inside a capped box; when it completes the line
 * becomes a summary on a UI SDK Collapsible trigger and the rows fold away
 * (`collapseOnComplete`), scrolling in a ScrollArea once reopened.
 *
 * Derived from beUI components/agents/agent-activity/index.tsx; see
 * docs/provenance.md.
 */
export function AgentActivity(props: AgentActivityProps) {
	const id = createUniqueId()
	const working = createMemo(() => (props.status ?? 'working') === 'working')
	const [internalOpen, setInternalOpen] = createSignal(
		untrack(() => props.defaultOpen ?? false),
	)
	const currentOpen = () => props.open ?? internalOpen()
	const expanded = () => working() || currentOpen()
	const type = createMemo(() =>
		props.items.length
			? contentType(props.items)
			: (props.contentType ?? 'mixed'),
	)
	const label = () => props.activeLabel ?? activeLabel(type())
	const completedSummary = () =>
		props.summary ?? summary(type(), props.items, props.duration ?? 0)
	const [height, setHeight] = createSignal(0)
	const maxHeight = () => Math.max(0, props.maxHeight ?? 208)
	const viewportHeight = () =>
		working() ? maxHeight() : Math.min(height(), maxHeight())
	const capped = () => height() > maxHeight()
	const scroll = createScrollAreaController()
	let previousWorking = untrack(working)
	let state = untrack(() => ({ working: working(), maxHeight: maxHeight() }))
	let controller: { sync: () => void } | undefined
	const attach = motion<HTMLDivElement>((element) => {
		const disposeRows = attachActivityRows(element)
		const disposeStream = attachActivityStream(element, {
			state: () => state,
			onHeight: setHeight,
			onController: (next) => {
				controller = next
			},
		})
		return () => {
			controller = undefined
			disposeStream()
			disposeRows()
		}
	})
	createEffect(
		() => ({ working: working(), maxHeight: maxHeight() }),
		(current) => {
			state = current
			controller?.sync()
		},
	)
	createEffect(
		() => ({
			working: working(),
			collapse: props.collapseOnComplete ?? true,
			controlled: props.open !== undefined,
			notify: props.onOpenChange,
		}),
		(current) => {
			if (previousWorking && !current.working) {
				const next = !current.collapse
				if (!current.controlled) setInternalOpen(next)
				current.notify?.(next)
			}
			previousWorking = current.working
		},
	)
	let frame = 0
	// Only the browser ever requests a frame: the server disposes this owner
	// after its render, where cancelAnimationFrame does not exist.
	onCleanup(() => {
		if (frame) cancelAnimationFrame(frame)
	})
	const setOpen = (next: boolean) => {
		if (working()) return
		if (props.open === undefined) setInternalOpen(next)
		props.onOpenChange?.(next)
		// Reopened, the log reads from its beginning, once the panel shows.
		cancelAnimationFrame(frame)
		if (next) frame = requestAnimationFrame(() => scroll.scrollToStart())
	}
	const scrollable = createMemo(() => capped() && expanded() && !working())
	const mask = () =>
		!capped()
			? undefined
			: working()
				? 'linear-gradient(to bottom, transparent, black 12px)'
				: 'linear-gradient(to bottom, transparent, black 12px, black calc(100% - 12px), transparent)'
	return (
		<Collapsible
			open={expanded()}
			onOpenChange={setOpen}
			data-status={working() ? 'working' : expanded() ? 'open' : 'closed'}
			data-content={type()}
			aria-busy={working() ? 'true' : 'false'}
			class={[stylex.attrs(s.root).class, props.class]}
		>
			<Show
				when={working()}
				fallback={
					<CollapsibleTrigger id={`${id}-trigger`} {...stylex.attrs(s.trigger)}>
						<span {...stylex.attrs(s.truncate)}>
							{props.renderCompletedStatus
								? props.renderCompletedStatus({
										summary: completedSummary(),
										duration: props.duration ?? 0,
									})
								: completedSummary()}
						</span>
						<ActivityChevron open={expanded()} />
					</CollapsibleTrigger>
				}
			>
				<div id={`${id}-trigger`} role="status" {...stylex.attrs(s.status)}>
					{props.renderWorkingStatus ? (
						props.renderWorkingStatus({
							label: label(),
							duration: props.duration ?? 0,
						})
					) : (
						<ThinkingIndicator
							words={[label()]}
							showIcon={false}
							role={undefined}
							styles={s.workingIndicator}
						/>
					)}
				</div>
			</Show>
			<CollapsiblePanel
				keepMounted
				role="region"
				aria-labelledby={`${id}-trigger`}
				{...stylex.attrs(agentStyles.disclosurePanel)}
			>
				<ScrollArea controller={scroll}>
					<ScrollAreaViewport
						styles={[
							s.viewport,
							!scrollable() && s.clipped,
							s.viewportSized(`${viewportHeight()}px`, mask() ?? null),
						]}
					>
						<ScrollAreaContent>
							<div
								ref={attach}
								role="list"
								class={[stylex.attrs(s.content).class, props.contentClass]}
							>
								<For each={props.items} keyed={(item) => item.id}>
									{(item) => (
										<div role="listitem" data-activity-row={item().id}>
											<ActivityRow item={item()} />
										</div>
									)}
								</For>
							</div>
						</ScrollAreaContent>
					</ScrollAreaViewport>
					<Show when={scrollable()}>
						<ScrollAreaScrollbar orientation="vertical" />
					</Show>
				</ScrollArea>
			</CollapsiblePanel>
		</Collapsible>
	)
}
