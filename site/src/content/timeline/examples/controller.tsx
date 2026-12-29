import { button } from '@celados/glaze/stylex/button'
import {
	createTimelineController,
	Timeline,
	TimelineItem,
} from '@celados/glaze/timeline'

export default function TimelineController() {
	const timeline = createTimelineController()
	return (
		<div style={{ display: 'grid', gap: '16px', width: '420px' }}>
			<div>
				<button
					type="button"
					onClick={() => timeline.focus('shipped')}
					{...button({ variant: 'secondary', size: 'compact' })}
				>
					Go to current step
				</button>
			</div>
			<Timeline aria-label="Order status" controller={timeline}>
				<TimelineItem
					value="placed"
					label="Order placed"
					datetime="2026-11-01"
					time="Nov 1"
					status="complete"
				/>
				<TimelineItem
					value="packed"
					label="Packed"
					datetime="2026-11-02"
					time="Nov 2"
					status="complete"
				/>
				<TimelineItem
					value="shipped"
					label="Shipped"
					datetime="2026-11-03"
					time="Nov 3"
					description="On its way with the carrier."
					status="current"
				/>
				<TimelineItem
					value="delivered"
					label="Delivered"
					datetime="2026-11-05"
					time="Nov 5"
					description="Expected by Thursday."
					status="upcoming"
				/>
			</Timeline>
		</div>
	)
}
