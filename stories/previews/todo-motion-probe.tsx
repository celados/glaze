import { createSignal, Show } from 'solid-js'

import { TodoList, type TodoItem } from '../../patterns/agents/todo-list'

// A deterministic fixture for progress, status, ordering and disposal regressions.
export function TodoMotionProbe() {
	const [items, setItems] = createSignal<TodoItem[]>([
		{ id: 'a', title: 'Stable task', status: 'in-progress', progress: 25 },
		{ id: 'b', title: 'Waiting task' },
	])
	const [mounted, setMounted] = createSignal(true)
	const update = (patch: Partial<TodoItem>) =>
		setItems((items) =>
			items.map((item) => (item.id === 'a' ? { ...item, ...patch } : item)),
		)
	return (
		<div>
			<button onClick={() => update({ progress: 75 })}>Set 75 percent</button>
			<button onClick={() => update({ progress: 10 })}>Set 10 percent</button>
			<button
				onClick={() => update({ status: 'in-progress', progress: undefined })}
			>
				Unknown progress
			</button>
			<button onClick={() => update({ status: 'completed' })}>
				Complete task
			</button>
			<button onClick={() => update({ status: 'cancelled' })}>
				Cancel task
			</button>
			<button onClick={() => setItems((items) => [...items].reverse())}>
				Reverse rows
			</button>
			<button
				onClick={() =>
					setItems((items) => items.filter((item) => item.id !== 'a'))
				}
			>
				Remove task
			</button>
			<button
				onClick={() =>
					setItems((items) => [...items, { id: 'c', title: 'New task' }])
				}
			>
				Append task
			</button>
			<button onClick={() => setMounted(false)}>Unmount list</button>
			<Show when={mounted()}>
				<TodoList items={items()} collapseOnComplete={false} />
			</Show>
		</div>
	)
}
