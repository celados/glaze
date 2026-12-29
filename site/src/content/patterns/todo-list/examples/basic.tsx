import * as stylex from '@stylexjs/stylex'
import { createEffect, createSignal } from 'solid-js'

import { TodoList, type TodoItem } from '~/patterns/agents/todo-list'

const s = stylex.create({
	root: {
		display: 'flex',
		width: '100%',
		maxWidth: 512,
		minHeight: 330,
	},
})

const tasks = [
	'Inspect the current data flow',
	'Update the response schema',
	'Add coverage for edge cases',
	'Run checks and prepare the result',
]
const ticks = 4

// The plan at a step of a fake run: four ticks per task.
const itemsAt = (step: number): TodoItem[] =>
	tasks.map((title, index) => {
		const started = step >= index * ticks
		const finished = step >= (index + 1) * ticks
		const percent = ((step % ticks) + 1) * 25
		return {
			id: `task-${index}`,
			title,
			status: finished ? 'completed' : started ? 'in-progress' : 'pending',
			progress: started && !finished ? percent : undefined,
			detail: started && !finished ? `${percent}%` : undefined,
		}
	})

// The frame's Replay (`replay: true`) mounts this afresh, restarting the run.
export default function TodoListBasic() {
	const [step, setStep] = createSignal(0)
	createEffect(step, (value) => {
		if (value >= tasks.length * ticks) return
		const timer = setTimeout(() => setStep(value + 1), 280)
		return () => clearTimeout(timer)
	})
	return (
		<div {...stylex.props(s.root)}>
			<TodoList items={itemsAt(step())} title="Implementation plan" />
		</div>
	)
}
