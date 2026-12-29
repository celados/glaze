import { InputMessage } from '@celados/glaze/input-message'
import { createSignal } from 'solid-js'

export default function InputMessageBasic() {
	const [value, setValue] = createSignal('')
	const [sent, setSent] = createSignal<string[]>([])
	return (
		<div style={{ width: '100%' }}>
			<InputMessage
				value={value()}
				onValueChange={(next) => setValue(next)}
				onSend={(message) => setSent((list) => [...list, message.text])}
				history={sent()}
			/>
		</div>
	)
}
