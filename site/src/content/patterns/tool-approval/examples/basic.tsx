import * as stylex from '@stylexjs/stylex'
import { createSignal, onCleanup } from 'solid-js'

import {
	ToolApproval,
	ToolApprovalCode,
	type ToolApprovalStatus,
} from '~/patterns/agents/tool-approval'

const s = stylex.create({
	root: { width: '100%', maxWidth: 512, minHeight: 320 },
})

// The app owns the status: approving moves it through a fake run. The frame's
// Replay (`replay: true`) mounts this afresh.
export default function ToolApprovalBasic() {
	const [status, setStatus] = createSignal<ToolApprovalStatus>('pending')
	let timers: ReturnType<typeof setTimeout>[] = []
	onCleanup(() => timers.forEach(clearTimeout))
	const approve = () => {
		setStatus('approving')
		timers = [
			setTimeout(() => setStatus('running'), 800),
			setTimeout(() => setStatus('complete'), 2000),
		]
	}
	return (
		<div {...stylex.attrs(s.root)}>
			<ToolApproval
				tool="terminal.run"
				description="The agent wants to run the project test suite in the current workspace."
				status={status()}
				defaultOpen
				parameters={[
					{
						id: 'command',
						label: 'Command',
						value: <ToolApprovalCode code="bun test tests/a11y.test.tsx" />,
					},
					{ id: 'directory', label: 'Directory', value: 'ui-components' },
				]}
				onApprove={approve}
				onAlwaysAllow={approve}
				onDeny={() => setStatus('denied')}
			/>
		</div>
	)
}
