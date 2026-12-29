import {
	IconBrain,
	IconCheck,
	IconGlobe,
	IconSearch,
} from '@celados/glaze/icons'
import {
	ThinkingStep,
	ThinkingSteps,
	ThinkingStepsContent,
	ThinkingStepsHeader,
	ThinkingStepSource,
	ThinkingStepSources,
	type StepStatus,
} from '@celados/glaze/thinking-steps'
import { createSignal, onSettled, Show } from 'solid-js'

const TOTAL = 4

export default function ThinkingStepsStreaming() {
	// How many steps have started; past TOTAL, the stream is done.
	const [started, setStarted] = createSignal(0)
	onSettled(() => {
		let count = 0
		const timer = setInterval(() => {
			count += 1
			setStarted(count)
			if (count > TOTAL) clearInterval(timer)
		}, 1200)
		return () => clearInterval(timer)
	})
	const status = (index: number): StepStatus =>
		started() > TOTAL || index < started() - 1
			? 'complete'
			: index === started() - 1
				? 'active'
				: 'pending'
	return (
		<ThinkingSteps style={{ width: '320px' }}>
			<ThinkingStepsHeader />
			<ThinkingStepsContent>
				<ThinkingStep
					icon={IconSearch}
					label="Searching for micka.design"
					status={status(0)}
					isLast={started() <= 1}
				>
					<Show when={started() > 1}>
						<ThinkingStepSources>
							<ThinkingStepSource delay={0.05}>x.com</ThinkingStepSource>
							<ThinkingStepSource delay={0.1}>google.com</ThinkingStepSource>
							<ThinkingStepSource delay={0.15}>github.com</ThinkingStepSource>
						</ThinkingStepSources>
					</Show>
				</ThinkingStep>
				<ThinkingStep
					icon={IconGlobe}
					label="Reading sources"
					status={status(1)}
					isLast={started() <= 2}
				/>
				<ThinkingStep
					icon={IconBrain}
					label="Analyzing portfolio"
					status={status(2)}
					isLast={started() <= 3}
				/>
				<ThinkingStep
					icon={IconCheck}
					label="Complete"
					status={status(3)}
					isLast
				/>
			</ThinkingStepsContent>
		</ThinkingSteps>
	)
}
