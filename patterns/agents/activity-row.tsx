import type { JSX } from '@solidjs/web'

import {
	IconCheck,
	IconCircle,
	IconFileText,
	IconEarth,
	IconImage,
	IconMessageSquare,
	IconPencilLine,
	IconSearch,
	IconSparkles,
	IconSquareTerminal,
	IconWrench,
} from '@celados/glaze/icons'
import { motion } from '@celados/glaze/motion'
import * as stylex from '@stylexjs/stylex'
import { createMemo, For, Match, Show, Switch } from 'solid-js'

import type {
	AgentActivityItem,
	AgentActivitySearch,
	AgentActivityStep,
	AgentActivityTool,
	AgentActivityTrace,
	AgentActivityText,
	AgentSearchResult,
} from './agent-activity-types'

import { attachActivityRows } from './activity.motion'
import { activityStyles as s } from './agent-activity-styles'

// Derived from beUI components/agents/agent-activity/activity-row.tsx; see
// docs/provenance.md.
function StepRow(props: { item: AgentActivityStep }) {
	const status = () => props.item.status ?? 'complete'
	const pending = createMemo(() => status() === 'pending')
	return (
		<div {...stylex.props(s.row)} data-step-status={status()}>
			<span aria-hidden="true" {...stylex.props(s.icon, s.stepIcon)}>
				<Switch fallback={<IconCircle size={12} stroke-width={1.5} />}>
					<Match when={status() === 'complete'}>
						<IconCheck size={16} stroke-width={1.8} />
					</Match>
					<Match when={status() === 'active'}>
						<span {...stylex.props(s.active)}>
							<span {...stylex.props(s.activeHalo)} />
							<span {...stylex.props(s.activeDot)} />
						</span>
					</Match>
				</Switch>
			</span>
			<span {...stylex.props(s.label, pending() && s.pending)}>
				{props.item.label}
			</span>
			<Show when={props.item.meta}>
				<span {...stylex.props(s.meta)}>{props.item.meta}</span>
			</Show>
		</div>
	)
}
function SearchResultContent(props: { result: AgentSearchResult }) {
	return (
		<>
			<span aria-hidden="true" {...stylex.props(s.resultIcon)}>
				{props.result.icon ?? <IconEarth size={12} stroke-width={2} />}
			</span>
			<span {...stylex.props(s.truncate, s.resultTitle)}>
				{props.result.title}
			</span>
			<Show when={props.result.domain}>
				<span {...stylex.props(s.truncate, s.pending)}>
					{props.result.domain}
				</span>
			</Show>
		</>
	)
}
function SearchResultRow(props: { result: AgentSearchResult }) {
	return (
		<Show
			when={props.result.url}
			fallback={
				<div {...stylex.props(s.result)}>
					<SearchResultContent result={props.result} />
				</div>
			}
		>
			<a href={props.result.url} {...stylex.props(s.result, s.resultLink)}>
				<SearchResultContent result={props.result} />
			</a>
		</Show>
	)
}
function SearchRow(props: { item: AgentActivitySearch }) {
	const attach = motion<HTMLDivElement>(attachActivityRows)
	const empty = createMemo(
		() => (props.item.results?.length ?? 0) === 0 && !props.item.moreCount,
	)
	return (
		<div {...stylex.props(s.group)}>
			<div {...stylex.props(s.row, s.search)}>
				<IconSearch aria-hidden="true" size={16} stroke-width={1.7} />
				<span {...stylex.props(s.truncate)}>{props.item.query}</span>
			</div>
			<div ref={attach} {...stylex.props(s.results, empty() && s.emptyResults)}>
				<For each={props.item.results ?? []} keyed={(result) => result.id}>
					{(result) => (
						<div data-activity-row={result().id}>
							<SearchResultRow result={result()} />
						</div>
					)}
				</For>
				<Show when={props.item.moreCount}>
					<div data-activity-row="__more" {...stylex.props(s.more)}>
						+{props.item.moreCount} more
					</div>
				</Show>
			</div>
		</div>
	)
}
function ActionIcon(props: { action: string; trace?: boolean }) {
	return (
		<Switch fallback={<IconWrench size={16} />}>
			<Match when={props.action === 'read'}>
				<Show when={props.trace} fallback={<IconFileText size={16} />}>
					<IconImage size={16} />
				</Show>
			</Match>
			<Match when={props.action === 'edit' || props.action === 'write'}>
				<IconPencilLine size={16} />
			</Match>
			<Match when={props.action === 'run'}>
				<IconSquareTerminal size={16} />
			</Match>
			<Match when={props.trace && props.action === 'thinking'}>
				<IconSparkles size={16} />
			</Match>
			<Match when={props.trace && props.action === 'message'}>
				<IconMessageSquare size={16} />
			</Match>
		</Switch>
	)
}
function ToolRow(props: { item: AgentActivityTool }) {
	return (
		<div {...stylex.props(s.row, s.tool)}>
			<span aria-hidden="true" {...stylex.props(s.icon)}>
				<ActionIcon action={props.item.action} />
			</span>
			<span {...stylex.props(s.action)}>
				{props.item.action.charAt(0).toUpperCase() + props.item.action.slice(1)}
			</span>
			<span {...stylex.props(s.target)}>{props.item.target}</span>
			<Show
				when={
					typeof props.item.additions === 'number' ||
					typeof props.item.deletions === 'number'
				}
			>
				<span {...stylex.props(s.changes)}>
					<Show when={typeof props.item.additions === 'number'}>
						<span {...stylex.props(s.added)}>+{props.item.additions}</span>
					</Show>
					<Show when={typeof props.item.deletions === 'number'}>
						<span {...stylex.props(s.removed)}>−{props.item.deletions}</span>
					</Show>
				</span>
			</Show>
		</div>
	)
}
function TraceRow(props: { item: AgentActivityTrace }) {
	return (
		<div {...stylex.props(s.trace)}>
			<span aria-hidden="true" {...stylex.props(s.icon)}>
				{props.item.icon ?? <ActionIcon action={props.item.kind} trace />}
			</span>
			<span {...stylex.props(s.action)}>{props.item.label}</span>
			<Show when={props.item.detail} fallback={<span />}>
				<span {...stylex.props(s.target)}>{props.item.detail}</span>
			</Show>
		</div>
	)
}
// Conditions return booleans, not the item: a streaming parent passes
// equivalent new item objects on every update, and an object condition makes
// its memo emit a new-but-equivalent value each time (the opt-in
// UNSTABLE_MEMO_OUTPUT cost check reports it).
export function ActivityRow(props: { item: AgentActivityItem }): JSX.Element {
	return (
		<Switch>
			<Match when={props.item.type === 'step'}>
				<StepRow item={props.item as AgentActivityStep} />
			</Match>
			<Match when={props.item.type === 'text'}>
				<div {...stylex.props(s.text)}>
					{(props.item as AgentActivityText).content}
				</div>
			</Match>
			<Match when={props.item.type === 'search'}>
				<SearchRow item={props.item as AgentActivitySearch} />
			</Match>
			<Match when={props.item.type === 'tool'}>
				<ToolRow item={props.item as AgentActivityTool} />
			</Match>
			<Match when={props.item.type === 'trace'}>
				<TraceRow item={props.item as AgentActivityTrace} />
			</Match>
		</Switch>
	)
}
