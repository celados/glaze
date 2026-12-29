import {
	IconBrain,
	IconCheck,
	IconGlobe,
	IconImage,
	IconSearch,
} from '@celados/glaze/icons'
import {
	ThinkingStep,
	ThinkingStepDetails,
	ThinkingStepImage,
	ThinkingSteps,
	ThinkingStepsContent,
	ThinkingStepsHeader,
	ThinkingStepSource,
	ThinkingStepSources,
	type StepStatus,
} from '@celados/glaze/thinking-steps'
import { createSignal, onSettled, Show } from 'solid-js'

const card =
	"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='1200' height='630'%3E%3Cdefs%3E%3ClinearGradient id='a' x1='0' y1='0' x2='1' y2='1'%3E%3Cstop offset='0' stop-color='%23c7d2fe'/%3E%3Cstop offset='1' stop-color='%23fbcfe8'/%3E%3C/linearGradient%3E%3C/defs%3E%3Crect width='1200' height='630' fill='url(%23a)'/%3E%3Ccircle cx='600' cy='315' r='120' fill='%23ffffff' fill-opacity='.6'/%3E%3C/svg%3E"

/** When each of the 7 beats lands, in ms from the start. */
const beats = [400, 1600, 2800, 3800, 5000, 6200, 7200]

export default function ThinkingStepsFull() {
	// How many beats have fired.
	const [fired, setFired] = createSignal(0)
	onSettled(() => {
		const timers = beats.map((at, index) =>
			setTimeout(() => setFired(index + 1), at),
		)
		return () => timers.forEach(clearTimeout)
	})
	const status = (index: number): StepStatus =>
		fired() >= beats.length || index < fired() - 1
			? 'complete'
			: index === fired() - 1
				? 'active'
				: 'pending'
	return (
		<ThinkingSteps style={{ width: '100%', 'max-width': '420px' }}>
			<ThinkingStepsHeader>Research Agent</ThinkingStepsHeader>
			<ThinkingStepsContent>
				<ThinkingStep
					icon={IconSearch}
					label="Searching for profiles"
					status={status(0)}
					isLast={fired() <= 1}
				>
					<Show when={fired() > 1}>
						<ThinkingStepSources>
							<ThinkingStepSource delay={0.05}>x.com</ThinkingStepSource>
							<ThinkingStepSource delay={0.1}>instagram.com</ThinkingStepSource>
							<ThinkingStepSource delay={0.15}>github.com</ThinkingStepSource>
						</ThinkingStepSources>
					</Show>
				</ThinkingStep>
				<ThinkingStep
					icon={IconImage}
					label="Found profile photo"
					description="micka.design profile from x.com"
					status={status(1)}
					isLast={fired() <= 2}
				>
					<Show when={fired() > 2}>
						<ThinkingStepImage src={card} caption="Profile card" />
					</Show>
				</ThinkingStep>
				<ThinkingStep
					icon={IconGlobe}
					label="Reading portfolio"
					status={status(2)}
					isLast={fired() <= 3}
				>
					<Show when={fired() > 3}>
						<ThinkingStepDetails
							summary="Explored 4 pages"
							details={[
								'Read about.html',
								'Read projects.html',
								'Read resume.pdf',
								'Read contact.html',
							]}
						/>
					</Show>
				</ThinkingStep>
				<ThinkingStep
					icon={IconSearch}
					label="Searching for recent work"
					status={status(3)}
					isLast={fired() <= 4}
				>
					<Show when={fired() > 4}>
						<ThinkingStepSources>
							<ThinkingStepSource delay={0.05}>figma.com</ThinkingStepSource>
							<ThinkingStepSource delay={0.1}>behance.net</ThinkingStepSource>
							<ThinkingStepSource delay={0.15}>google.com</ThinkingStepSource>
						</ThinkingStepSources>
					</Show>
				</ThinkingStep>
				<ThinkingStep
					icon={IconBrain}
					label="Analyzing results"
					description="Compiling findings into a summary."
					status={status(4)}
					isLast={fired() <= 5}
				/>
				<ThinkingStep
					icon={IconCheck}
					label="Research complete"
					status={status(5)}
					isLast
				/>
			</ThinkingStepsContent>
		</ThinkingSteps>
	)
}
