import {
	ThinkingStep,
	ThinkingSteps,
	ThinkingStepsContent,
	ThinkingStepsHeader,
} from '../../../../src/components/thinking-steps'

export const claim = '[data-testid="thinking-header"] *'

export function Fixture() {
	return (
		<ThinkingSteps running={false}>
			<ThinkingStepsHeader data-testid="thinking-header" meta={<b>4s</b>}>
				<i>Thought</i>
			</ThinkingStepsHeader>
			<ThinkingStepsContent>
				<ThinkingStep label="Read the brief" />
			</ThinkingStepsContent>
		</ThinkingSteps>
	)
}
