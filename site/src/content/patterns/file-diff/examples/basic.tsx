import * as stylex from '@stylexjs/stylex'
import { createEffect, createSignal } from 'solid-js'

import { FileDiff, type FileDiffLine } from '~/patterns/agents/file-diff'

const s = stylex.create({
	root: { width: '100%', maxWidth: 512, minHeight: 260 },
})

const lines: FileDiffLine[] = [
	{
		id: '1',
		oldLine: 18,
		newLine: 18,
		content: 'export async function runTask() {',
	},
	{ id: '2', type: 'removed', oldLine: 19, content: '  return execute(task);' },
	{
		id: '3',
		type: 'added',
		newLine: 19,
		content: '  const result = await execute(task);',
	},
	{
		id: '4',
		type: 'added',
		newLine: 20,
		content: '  return normalize(result);',
	},
	{ id: '5', oldLine: 20, newLine: 21, content: '}' },
]

// A fake edit stream: one line every 360ms, then complete. The frame's Replay
// (`replay: true`) mounts this afresh.
export default function FileDiffBasic() {
	const [count, setCount] = createSignal(0)
	createEffect(count, (value) => {
		if (value > lines.length) return
		const timer = setTimeout(() => setCount(value + 1), value ? 360 : 180)
		return () => clearTimeout(timer)
	})
	return (
		<div {...stylex.props(s.root)}>
			<FileDiff
				file="src/runner.ts"
				lines={lines.slice(0, count())}
				status={count() > lines.length ? 'complete' : 'streaming'}
				copyText={lines.map((line) => line.content).join('\n')}
				maxHeight={150}
			/>
		</div>
	)
}
