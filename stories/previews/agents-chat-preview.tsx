import * as stylex from '@stylexjs/stylex'
import { createEffect, createSignal, onCleanup, Show } from 'solid-js'

import {
	AgentProgress,
	ReasoningText,
} from '../../patterns/agents/loading-states'
import { TodoList, type TodoItem } from '../../patterns/agents/todo-list'
import { IconRotateCcw } from '../../src/components/icons'
import { todoPreviewStyles } from './agents-todo-preview.stylex'

const todoTasks = [
	'Inspect the current data flow',
	'Update the response schema',
	'Add coverage for edge cases',
	'Run checks and prepare the result',
]
const todoTicksPerTask = 4

function todoItemsAtStep(step: number): TodoItem[] {
	return todoTasks.map((title, index) => {
		const started = step >= index * todoTicksPerTask
		const finished = step >= (index + 1) * todoTicksPerTask
		return {
			id: `task-${index}`,
			title,
			status: finished ? 'completed' : started ? 'in-progress' : 'pending',
			progress:
				started && !finished ? ((step % todoTicksPerTask) + 1) * 25 : undefined,
			detail:
				started && !finished
					? `${((step % todoTicksPerTask) + 1) * 25}%`
					: undefined,
		}
	})
}

function TodoRun() {
	const [step, setStep] = createSignal(0)
	let timer: number | undefined
	onCleanup(() => window.clearTimeout(timer))
	createEffect(
		() => step(),
		(value) => {
			window.clearTimeout(timer)
			if (value >= todoTasks.length * todoTicksPerTask) return
			timer = window.setTimeout(() => setStep(value + 1), 280)
		},
	)
	return (
		<TodoList items={todoItemsAtStep(step())} title="Implementation plan" />
	)
}

export function TodoListPreview() {
	const [run, setRun] = createSignal(0)
	return (
		<div
			data-testid="agents-todo-preview"
			{...stylex.attrs(todoPreviewStyles.root)}
		>
			<Show when={run() + 1} keyed>
				{(_run) => <TodoRun />}
			</Show>
			<button
				type="button"
				onClick={() => setRun((n) => n + 1)}
				{...stylex.attrs(todoPreviewStyles.replay)}
			>
				<IconRotateCcw aria-hidden="true" size={12} />
				Replay
			</button>
		</div>
	)
}

export function AgentProgressPreview() {
	return (
		<div data-testid="agents-progress-preview" style={{ 'font-size': '16px' }}>
			<AgentProgress label="Churning" initialSeconds={151.6} />
		</div>
	)
}

export function ReasoningTextPreview() {
	return (
		<div
			data-testid="agents-reasoning-preview"
			style={{
				display: 'grid',
				width: '100%',
				'max-width': '384px',
				gap: '28px',
			}}
		>
			<div style={{ display: 'grid', gap: '8px' }}>
				<span>Cascade</span>
				<ReasoningText
					variant="cascade"
					phrases={[
						'Thinking',
						'Reading the request',
						'Working through the details',
						'Preparing the answer',
					]}
				/>
			</div>
			<div style={{ display: 'grid', gap: '8px' }}>
				<span>Swap</span>
				<ReasoningText
					variant="swap"
					phrases={[
						'Thinking',
						'Reading the request',
						'Working through the details',
						'Preparing the answer',
					]}
				/>
			</div>
			<div style={{ display: 'grid', gap: '8px' }}>
				<span>Scramble</span>
				<ReasoningText
					variant="scramble"
					phrases={['Thinking', 'Searching', 'Reasoning', 'Composing']}
				/>
			</div>
		</div>
	)
}
