import * as stylex from '@stylexjs/stylex'

import { AgentCode } from '~/patterns/agents/agent-code'
import { ToolResult } from '~/patterns/agents/tool-result'

const s = stylex.create({ root: { width: '100%', maxWidth: 512 } })

const response = `{
  "error": "rate_limit_exceeded",
  "retryAfter": 30,
  "requestId": "req_8f21"
}`

export default function ToolResultRequest() {
	return (
		<div {...stylex.props(s.root)}>
			<ToolResult
				tool="http.request"
				kind="request"
				title="Request failed"
				meta="429"
				status="error"
				copyText={response}
				onRetry={() => {}}
				collapseOnComplete={false}
			>
				<AgentCode code={response} language="json" />
			</ToolResult>
		</div>
	)
}
