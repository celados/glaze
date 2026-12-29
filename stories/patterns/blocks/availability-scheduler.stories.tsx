import type { Meta } from 'storybook-solidjs-vite'

import * as stylex from '@stylexjs/stylex'

import { AvailabilityScheduler } from '../../../patterns/blocks/availability-scheduler'
import { previewStory } from '../../previews/preview-story'

const s = stylex.create({
	schedulerStage: { display: 'flex', width: '100%', justifyContent: 'center' },
})

function AvailabilitySchedulerPreview() {
	return (
		<div {...stylex.props(s.schedulerStage)}>
			<AvailabilityScheduler />
		</div>
	)
}

const meta = { title: 'Patterns/Blocks/Availability Scheduler' } satisfies Meta

export default meta

/** Weekly availability with time ranges and copy-to-day controls. */
export const Default = previewStory(() => <AvailabilitySchedulerPreview />)
