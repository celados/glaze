import type { TimelineStatus } from '@ui-sdk/solid/timeline'

import { For } from 'solid-js'

import { Timeline, TimelineItem } from '../../../../src/components/timeline'

export const claim = '[data-slot="timeline"], [data-slot="timeline-item"]'

const steps: { value: string; label: string; status: TimelineStatus }[] = [
	{ value: 'stage-a', label: 'Stage A', status: 'complete' },
	{ value: 'stage-b', label: 'Stage B', status: 'current' },
	{ value: 'stage-c', label: 'Stage C', status: 'upcoming' },
]

export function Fixture() {
	return (
		<section data-testid="timelines">
			<Timeline aria-label="Stages">
				<For each={steps}>
					{(step) => (
						<TimelineItem
							{...step}
							time="Nov 1"
							datetime="2026-11-01"
							description={`${step.label} notes`}
						/>
					)}
				</For>
			</Timeline>
		</section>
	)
}
