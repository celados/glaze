import { InputMessage } from '@celados/glaze/input-message'
import { createSignal, For } from 'solid-js'

export default function InputMessageSendHandler() {
	const [log, setLog] = createSignal<string[]>([])
	return (
		<div style={{ display: 'grid', gap: '12px', width: '100%' }}>
			<InputMessage
				defaultValue="Keep this draft"
				placeholder="Press Enter to send. Shift+Enter for newline."
				onSend={(message, details) => {
					// cancel() keeps the draft where it is.
					if (message.text.startsWith('Keep')) {
						details.cancel()
						return
					}
					setLog((list) => [...list, `${details.reason}: ${message.text}`])
				}}
			/>
			<For each={log()}>{(line) => <code>{line}</code>}</For>
		</div>
	)
}
