import * as stylex from '@stylexjs/stylex'
import { createSignal, onCleanup } from 'solid-js'

import { agentStyles as s } from '../../patterns/agents/agents-styles'
import {
	ToolApproval,
	ToolApprovalCode,
	type ToolApprovalStatus,
} from '../../patterns/agents/tool-approval'
import { ReplayButton } from './replay-button'

// ToolApproval (patterns/agents) through its approval lifecycle, restored from
// 0b602f58^ stories/previews/agents-media-preview.tsx.

export function ToolApprovalPreview() {
	const [status, setStatus] = createSignal<ToolApprovalStatus>('pending')
	const [open, setOpen] = createSignal(true)
	let timers: number[] = []
	const clear = () => {
		timers.forEach(window.clearTimeout)
		timers = []
	}
	onCleanup(clear)
	const approve = () => {
		clear()
		setStatus('approving')
		timers = [
			window.setTimeout(() => setStatus('approved'), 600),
			window.setTimeout(() => setStatus('running'), 1150),
			window.setTimeout(() => setStatus('complete'), 2200),
		]
	}
	const replay = () => {
		clear()
		setStatus('pending')
		setOpen(true)
	}
	return (
		<div {...stylex.props(s.approvalPreview)}>
			<ToolApproval
				tool="terminal.run"
				title={
					status() === 'pending' ? 'Allow this tool to run?' : 'Terminal access'
				}
				description="The agent wants to run the project test suite in the current workspace."
				status={status()}
				open={open()}
				onOpenChange={setOpen}
				parameters={[
					{
						id: 'command',
						label: 'Command',
						value: (
							<ToolApprovalCode
								code="bun test tests/a11y.test.tsx"
								language="bash"
							/>
						),
					},
					{ id: 'directory', label: 'Directory', value: 'ui-components' },
				]}
				onApprove={approve}
				onAlwaysAllow={approve}
				onDeny={() => {
					clear()
					setStatus('denied')
				}}
			/>
			<ReplayButton onClick={replay} />
		</div>
	)
}
