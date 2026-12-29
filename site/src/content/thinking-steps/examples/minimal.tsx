import {
	ThinkingStep,
	ThinkingSteps,
	ThinkingStepsContent,
	ThinkingStepsHeader,
} from '@celados/glaze/thinking-steps'

export default function ThinkingStepsMinimal() {
	return (
		<ThinkingSteps style={{ width: '320px' }}>
			<ThinkingStepsHeader />
			<ThinkingStepsContent>
				<ThinkingStep showIcon={false} label="Ran a command" />
				<ThinkingStep showIcon={false} label="Done" isLast />
			</ThinkingStepsContent>
		</ThinkingSteps>
	)
}
