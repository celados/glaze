import { Timeline, TimelineItem } from '@celados/glaze/timeline'

export default function TimelineColor() {
	return (
		<div style={{ display: 'grid', gap: '24px', width: '100%' }}>
			<Timeline aria-label="Success" orientation="horizontal" color="success">
				<TimelineItem label="Built" status="complete" />
				<TimelineItem label="Tested" status="current" />
				<TimelineItem label="Shipped" status="upcoming" />
			</Timeline>
			<Timeline aria-label="Ink" orientation="horizontal" color="gray">
				<TimelineItem label="Drafted" status="complete" />
				<TimelineItem label="Reviewed" status="current" />
				<TimelineItem label="Published" status="upcoming" />
			</Timeline>
		</div>
	)
}
