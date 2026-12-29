import * as stylex from '@stylexjs/stylex'
import { createEffect, createSignal, Show } from 'solid-js'

import { agentStyles as s } from '../../patterns/agents/agents-styles'
import { FileDiff, type FileDiffLine } from '../../patterns/agents/file-diff'
import { ReplayButton } from './replay-button'

// FileDiff (patterns/agents) on a scripted edit stream, restored from
// 0b602f58^ stories/previews/agents-code-preview.tsx.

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
function FileRun() {
	const [visible, setVisible] = createSignal(0)
	const [complete, setComplete] = createSignal(false)
	createEffect(
		() => true,
		() => {
			const timers = lines.map((_, index) =>
				window.setTimeout(() => setVisible(index + 1), index * 360 + 180),
			)
			timers.push(
				window.setTimeout(() => setComplete(true), lines.length * 360 + 480),
			)
			return () => timers.forEach(window.clearTimeout)
		},
	)
	return (
		<FileDiff
			file="src/runner.ts"
			lines={lines.slice(0, visible())}
			status={complete() ? 'complete' : 'streaming'}
			copyText={lines.map((line) => line.content).join('\n')}
			maxHeight={150}
		/>
	)
}
export function FileDiffPreview() {
	const [run, setRun] = createSignal(1)
	return (
		<div {...stylex.props(s.diffPreview)}>
			<Show when={run()} keyed>
				{(_run) => <FileRun />}
			</Show>
			<ReplayButton onClick={() => setRun(run() + 1)} />
		</div>
	)
}
