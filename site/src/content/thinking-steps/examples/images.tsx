import { IconBrain, IconImage, IconSearch } from '@celados/glaze/icons'
import {
	ThinkingStep,
	ThinkingStepImage,
	ThinkingSteps,
	ThinkingStepsContent,
	ThinkingStepsHeader,
} from '@celados/glaze/thinking-steps'

const screenshot =
	"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='1200' height='600'%3E%3Cdefs%3E%3ClinearGradient id='a' x1='0' y1='0' x2='1' y2='1'%3E%3Cstop offset='0' stop-color='%23e0e7ff'/%3E%3Cstop offset='1' stop-color='%23fde68a'/%3E%3C/linearGradient%3E%3C/defs%3E%3Crect width='1200' height='600' fill='url(%23a)'/%3E%3Crect x='96' y='96' width='520' height='72' rx='16' fill='%23171717' fill-opacity='.82'/%3E%3Crect x='96' y='208' width='760' height='28' rx='14' fill='%23171717' fill-opacity='.35'/%3E%3Crect x='96' y='400' width='200' height='64' rx='32' fill='%23171717'/%3E%3C/svg%3E"

export default function ThinkingStepsImages() {
	return (
		<ThinkingSteps style={{ width: '320px' }}>
			<ThinkingStepsHeader>Vision Agent</ThinkingStepsHeader>
			<ThinkingStepsContent>
				<ThinkingStep icon={IconSearch} label="Searching for reference" />
				<ThinkingStep icon={IconImage} label="Found screenshot">
					<ThinkingStepImage src={screenshot} caption="Homepage screenshot" />
				</ThinkingStep>
				<ThinkingStep
					icon={IconBrain}
					label="Analyzing layout"
					description="Inspecting spacing, typography scale, and color usage."
					status="active"
					isLast
				/>
			</ThinkingStepsContent>
		</ThinkingSteps>
	)
}
