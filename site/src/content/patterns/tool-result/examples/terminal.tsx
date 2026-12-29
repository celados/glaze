import * as stylex from '@stylexjs/stylex'
import { createEffect, createSignal } from 'solid-js'

import { ToolResult, ToolResultOutput } from '~/patterns/agents/tool-result'

const s = stylex.create({
	root: { width: '100%', maxWidth: 512, minHeight: 280 },
})

const output = [
	'$ bun test tests/a11y.test.tsx',
	'bun test v1.3.14',
	'✓ StreamingResponse complete',
	'✓ ToolApproval pending',
	'✓ Citations expanded',
	'49 pass · 0 fail',
]

// A fake run: one line every 420ms, then success. The frame's Replay
// (`replay: true`) mounts this afresh.
export default function ToolResultTerminal() {
	const [count, setCount] = createSignal(0)
	createEffect(count, (value) => {
		if (value > output.length) return
		const timer = setTimeout(() => setCount(value + 1), value ? 420 : 180)
		return () => clearTimeout(timer)
	})
	const done = () => count() > output.length
	const text = () => output.slice(0, count()).join('\n')
	return (
		<div {...stylex.props(s.root)}>
			<ToolResult
				tool="terminal.run"
				kind="terminal"
				title={done() ? 'Tests passed' : 'Running accessibility tests'}
				meta={done() ? '2.9s' : undefined}
				status={done() ? 'success' : 'running'}
				copyText={text()}
				maxHeight={150}
			>
				<ToolResultOutput>{text()}</ToolResultOutput>
			</ToolResult>
		</div>
	)
}
