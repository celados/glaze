import { IconCheck, IconGlobe, IconSearch } from '@celados/glaze/icons'
import {
	ThinkingStep,
	ThinkingStepDetails,
	ThinkingSteps,
	ThinkingStepsContent,
	ThinkingStepsHeader,
} from '@celados/glaze/thinking-steps'

export default function ThinkingStepsBasic() {
	return (
		<ThinkingSteps style={{ width: '320px' }}>
			<ThinkingStepsHeader />
			<ThinkingStepsContent>
				<ThinkingStep icon={IconSearch} label="Searched the web" />
				<ThinkingStep icon={IconGlobe} label="Read 3 sources">
					<ThinkingStepDetails
						summary="Explored 4 files"
						details={[
							'Read accordion.tsx',
							'Read badge.tsx',
							'Read use-fluid-hover.ts',
							'Read components.ts',
						]}
					/>
				</ThinkingStep>
				<ThinkingStep icon={IconCheck} label="Done" isLast />
			</ThinkingStepsContent>
		</ThinkingSteps>
	)
}
