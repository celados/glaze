import { InputMessage } from '@celados/glaze/input-message'

export default function InputMessageDisabled() {
	return (
		<div style={{ width: '100%' }}>
			<InputMessage disabled defaultValue="Replies are closed" />
		</div>
	)
}
