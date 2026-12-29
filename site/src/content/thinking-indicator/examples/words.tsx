import { ThinkingIndicator } from '@celados/glaze/thinking-indicator'

export default function ThinkingIndicatorWords() {
	return (
		<>
			<ThinkingIndicator
				words={['Loading the dashboard', 'Fetching metrics', 'Almost there']}
				interval={2400}
			/>
			<ThinkingIndicator words={['Saving changes']} />
		</>
	)
}
