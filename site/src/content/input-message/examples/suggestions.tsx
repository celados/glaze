import { InputMessage } from '@celados/glaze/input-message'

export default function InputMessageSuggestions() {
	return (
		<div style={{ width: '100%' }}>
			<InputMessage
				placeholderSuggestion="Why is every other input box so stiff?"
				suggestions={[
					'What is Fluid Functionalism about?',
					'How are the springs behind these animations tuned?',
					'Install the InputMessage component in my project',
				]}
			/>
		</div>
	)
}
