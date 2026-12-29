import * as stylex from '@stylexjs/stylex'
import { createEffect, createSignal, Show } from 'solid-js'

import { AgentCode } from '../../patterns/agents/agent-code'
import { agentStyles as s } from '../../patterns/agents/agents-styles'
import {
	ToolResult,
	ToolResultOutput,
	type ToolResultStatus,
} from '../../patterns/agents/tool-result'
import { ReplayButton } from './replay-button'

// ToolResult (patterns/agents) on scripted runs, restored from 0b602f58^
// stories/previews/agents-code-preview.tsx.

const preview = stylex.create({ tall: { height: 330 } })

const outputLines = [
	'$ bun test tests/a11y.test.tsx',
	'bun test v1.3.14',
	'✓ StreamingResponse complete',
	'✓ ToolApproval pending',
	'✓ Citations expanded',
	'49 pass · 0 fail',
]
const response =
	'{\n  "error": "rate_limit_exceeded",\n  "retryAfter": 30,\n  "requestId": "req_8f21"\n}'
function ToolRun(props: { request: boolean; replay: () => void }) {
	const [visible, setVisible] = createSignal(0)
	const [status, setStatus] = createSignal<ToolResultStatus>('running')
	createEffect(
		() => props.request,
		(request) => {
			const steps = request ? 3 : outputLines.length
			const interval = request ? 600 : 420
			const timers = Array.from({ length: steps }, (_, index) =>
				window.setTimeout(() => setVisible(index + 1), index * interval + 180),
			)
			timers.push(
				window.setTimeout(
					() => setStatus(request ? 'error' : 'success'),
					steps * interval + 480,
				),
			)
			return () => timers.forEach(window.clearTimeout)
		},
	)
	const output = () => outputLines.slice(0, visible()).join('\n')
	return (
		<ToolResult
			tool={props.request ? 'http.request' : 'terminal.run'}
			title={
				props.request
					? status() === 'running'
						? 'Fetching project activity'
						: 'Request failed'
					: status() === 'running'
						? 'Running accessibility tests'
						: 'Tests passed'
			}
			kind={props.request ? 'request' : 'terminal'}
			status={status()}
			meta={
				props.request
					? status() === 'error'
						? '429'
						: 'GET /v1/activity'
					: status() === 'success'
						? '2.9s'
						: undefined
			}
			copyText={props.request ? response : output()}
			onRetry={props.replay}
			collapseOnComplete={!props.request}
			maxHeight={150}
		>
			<Show
				when={props.request}
				fallback={<ToolResultOutput>{output()}</ToolResultOutput>}
			>
				<Show
					when={visible() >= 3}
					fallback={
						<ToolResultOutput>
							{visible() === 0
								? 'Preparing request…'
								: visible() === 1
									? 'GET /v1/activity\nConnecting…'
									: 'GET /v1/activity\nWaiting for response…'}
						</ToolResultOutput>
					}
				>
					<AgentCode code={response} language="json" />
				</Show>
			</Show>
		</ToolResult>
	)
}
export function ToolResultPreview(props: { request?: boolean }) {
	const [run, setRun] = createSignal(1)
	const replay = () => setRun(run() + 1)
	return (
		<div {...stylex.attrs(s.diffPreview, preview.tall)}>
			<Show when={run()} keyed>
				{(_run) => <ToolRun request={props.request ?? false} replay={replay} />}
			</Show>
			<ReplayButton onClick={replay} />
		</div>
	)
}
