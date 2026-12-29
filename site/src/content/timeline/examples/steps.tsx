import { button } from '@celados/glaze/stylex/button'
import { Timeline, TimelineItem } from '@celados/glaze/timeline'
import { createSignal, For } from 'solid-js'

const steps = ['Cart', 'Shipping', 'Payment', 'Review']

export default function TimelineSteps() {
	const [step, setStep] = createSignal(1)
	const status = (index: number) =>
		index < step() ? 'complete' : index === step() ? 'current' : 'upcoming'
	return (
		<div style={{ display: 'grid', gap: '16px', width: '100%' }}>
			<Timeline aria-label="Checkout" orientation="horizontal" loop={false}>
				<For each={steps}>
					{(name, index) => (
						<TimelineItem
							value={name.toLowerCase()}
							label={name}
							status={status(index())}
						/>
					)}
				</For>
			</Timeline>
			<div>
				<button
					type="button"
					onClick={() => setStep((n) => (n + 1) % (steps.length + 1))}
					{...button({ variant: 'secondary', size: 'compact' })}
				>
					Next step
				</button>
			</div>
		</div>
	)
}
