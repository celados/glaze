import type { JSX } from '@solidjs/web'

import { IconChevronDown, IconListTodo } from '@celados/glaze/icons'
import { motion } from '@celados/glaze/motion'
import * as stylex from '@stylexjs/stylex'
import {
	createEffect,
	createMemo,
	createSignal,
	createUniqueId,
	For,
	untrack,
	Show,
} from 'solid-js'

import { ActionSwapRollText } from '../effects/action-swap-roll'
import { attachActivityRows, attachActivityChevron } from './activity.motion'
import { AgentDisclosure } from './agent-disclosure'
import { agentStyles as s } from './agents-styles'
import { attachTodoStatus, attachTodoHeader } from './todo.motion'

export type TodoItemStatus =
	| 'pending'
	| 'in-progress'
	| 'completed'
	| 'cancelled'

export type TodoItem = {
	id: string
	title: JSX.Element
	status?: TodoItemStatus
	progress?: number
	detail?: JSX.Element
}

export type TodoListProps = {
	items: TodoItem[]
	title?: JSX.Element
	open?: boolean
	defaultOpen?: boolean
	onOpenChange?: (open: boolean) => void
	collapseOnComplete?: boolean
	maxHeight?: number
	class?: string
}

function statusLabel(status: TodoItemStatus) {
	if (status === 'in-progress') return 'In progress'
	if (status === 'completed') return 'Completed'
	if (status === 'cancelled') return 'Cancelled'
	return 'Pending'
}

function TodoHeaderIcon(props: { complete: boolean }) {
	const attach = motion(attachTodoHeader)
	return (
		<span
			ref={attach}
			data-complete={props.complete ? 'true' : 'false'}
			aria-hidden="true"
			{...stylex.attrs(s.todoHeaderIcon)}
		>
			<svg
				data-header-complete
				viewBox="0 0 24 24"
				{...stylex.attrs(s.todoHeaderCompleteGlyph)}
			>
				<circle cx="12" cy="12" r="9" fill="currentColor" />
				<path
					d="M7.5 12.25 10.5 15.25 16.75 8.75"
					fill="none"
					stroke="white"
					stroke-width="2.25"
					stroke-linecap="round"
					stroke-linejoin="round"
				/>
			</svg>
			<span data-header-todo {...stylex.attrs(s.todoHeaderTodo)}>
				<IconListTodo {...stylex.attrs(s.todoHeaderGlyph)} />
			</span>
		</span>
	)
}
function TodoStatusIcon(props: { status: TodoItemStatus }) {
	const active = createMemo(() => props.status === 'in-progress')
	const cancelled = createMemo(() => props.status === 'cancelled')
	const solid = createMemo(() => props.status !== 'pending')
	return (
		<svg
			data-todo-status
			aria-hidden="true"
			viewBox="0 0 24 24"
			{...stylex.attrs(
				s.todoStatusSvg,
				active() && s.todoStatusActive,
				cancelled() && s.todoStatusCancelled,
			)}
		>
			<circle
				data-todo-background
				cx="12"
				cy="12"
				r="9"
				{...stylex.attrs(
					s.todoStatusBackground,
					solid() && s.todoStatusBackgroundSolid,
					active() && s.todoStatusBackgroundActive,
				)}
			/>
			<circle
				data-todo-ring
				cx="12"
				cy="12"
				r="9"
				pathLength="1"
				{...stylex.attrs(s.todoStatusRing)}
			/>
			<path
				data-todo-check
				d="M7.5 12.25 10.5 15.25 16.75 8.75"
				{...stylex.attrs(s.todoStatusCheck)}
			/>
			<path
				data-todo-cross
				d="M8.5 8.5 15.5 15.5M15.5 8.5 8.5 15.5"
				{...stylex.attrs(s.todoStatusCross)}
			/>
		</svg>
	)
}
function TodoRow(props: { item: TodoItem }) {
	const attach = motion(attachTodoStatus)
	const status = createMemo(() => props.item.status ?? 'pending')
	const isCancelled = createMemo(() => status() === 'cancelled')
	const isComplete = createMemo(() => status() === 'completed')
	const isActive = createMemo(() => status() === 'in-progress')
	const isPending = createMemo(() => status() === 'pending')
	return (
		<li
			ref={attach}
			data-activity-row={props.item.id}
			data-status={status()}
			data-progress={props.item.progress}
			{...stylex.attrs(s.todoItem)}
		>
			<TodoStatusIcon status={status()} />
			<span {...stylex.attrs(s.srOnly)}>{statusLabel(status())}: </span>
			<span
				{...stylex.attrs(
					s.todoTitleText,
					isPending() && s.todoPendingTitle,
					isActive() && s.todoActiveTitle,
					isComplete() && s.todoCompletedTitle,
					isCancelled() && s.todoCancelledTitle,
				)}
			>
				<span {...stylex.attrs(s.todoTitleInner)}>
					{props.item.title}
					<span
						data-todo-strike
						aria-hidden="true"
						{...stylex.attrs(s.todoStrike)}
					/>
				</span>
			</span>
			<Show when={props.item.detail}>
				<span {...stylex.attrs(s.todoDetail)}>{props.item.detail}</span>
			</Show>
		</li>
	)
}

export function TodoList(props: TodoListProps) {
	const baseId = createUniqueId()
	const triggerId = `${baseId}-trigger`
	const contentId = `${baseId}-content`
	let viewport: HTMLDivElement | undefined
	const [internalOpen, setInternalOpen] = createSignal(
		untrack(() => props.defaultOpen ?? true),
	)
	const currentOpen = () => props.open ?? internalOpen()
	let openState = untrack(currentOpen)
	let chevronController: { sync: () => void } | undefined
	const chevron = motion<HTMLSpanElement>((element) =>
		attachActivityChevron(element, {
			open: () => openState,
			onController: (controller) => {
				chevronController = controller
			},
		}),
	)
	createEffect(currentOpen, (open) => {
		openState = open
		chevronController?.sync()
	})
	const rows = motion<HTMLOListElement>((element) =>
		attachActivityRows(element, { initial: false }),
	)

	const completed = () =>
		props.items.filter((item) => (item.status ?? 'pending') === 'completed')
			.length
	const allComplete = createMemo(
		() => props.items.length > 0 && completed() === props.items.length,
	)
	const setOpen = (next: boolean) => {
		if (props.open === undefined) setInternalOpen(next)
		props.onOpenChange?.(next)
	}
	createEffect(
		() => ({
			complete: allComplete(),
			collapse: props.collapseOnComplete ?? true,
			controlled: props.open !== undefined,
			notify: props.onOpenChange,
		}),
		(current, previous) => {
			const next =
				previous?.complete && !current.complete
					? true
					: !previous?.complete && current.complete && current.collapse
						? false
						: undefined
			if (next === undefined) return
			if (!current.controlled) setInternalOpen(next)
			current.notify?.(next)
		},
	)
	createEffect(
		() => props.items.length,
		(length) => {
			if (!viewport || length === 0) return
			const frame = requestAnimationFrame(() => {
				if (!viewport || viewport.scrollHeight <= viewport.clientHeight) return
				const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
				viewport.scrollTo({
					top: viewport.scrollHeight,
					behavior: reduced ? 'auto' : 'smooth',
				})
			})
			return () => cancelAnimationFrame(frame)
		},
	)
	return (
		<section
			aria-label="Agent task list"
			{...stylex.attrs(s.todoRoot)}
			class={[stylex.attrs(s.todoRoot).class, props.class]}
		>
			<button
				id={triggerId}
				type="button"
				aria-expanded={currentOpen() ? 'true' : 'false'}
				aria-controls={contentId}
				onClick={() => setOpen(!currentOpen())}
				{...stylex.attrs(s.todoHeader)}
			>
				<TodoHeaderIcon complete={allComplete()} />
				<h3 {...stylex.attrs(s.todoTitle)}>{props.title ?? 'To-dos'}</h3>
				<span
					{...stylex.attrs(s.todoCount, allComplete() && s.todoCountComplete)}
				>
					<span {...stylex.attrs(s.srOnly)}>
						{completed()} of {props.items.length} tasks completed
					</span>
					<span aria-hidden="true" {...stylex.attrs(s.todoCountValue)}>
						<ActionSwapRollText value={String(completed())}>
							{completed()}
						</ActionSwapRollText>
						<span>/</span>
						<span>{props.items.length}</span>
					</span>
				</span>
				<span ref={chevron} aria-hidden="true" {...stylex.attrs(s.todoChevron)}>
					<IconChevronDown {...stylex.attrs(s.todoChevronGlyph)} />
				</span>
			</button>
			<AgentDisclosure
				id={contentId}
				role="region"
				aria-labelledby={triggerId}
				open={currentOpen()}
			>
				<div
					ref={viewport}
					{...stylex.attrs(
						s.todoViewport,
						s.cappedHeight(`${props.maxHeight ?? 248}px`),
					)}
				>
					<Show
						when={props.items.length}
						fallback={<p {...stylex.attrs(s.todoEmpty)}>No tasks yet</p>}
					>
						<ol ref={rows} aria-live="polite" {...stylex.attrs(s.todoList)}>
							{/* IDs preserve each row and its in-flight progress animation across immutable updates. */}
							<For each={props.items} keyed={(item) => item.id}>
								{(item) => <TodoRow item={item()} />}
							</For>
						</ol>
					</Show>
				</div>
			</AgentDisclosure>
		</section>
	)
}
