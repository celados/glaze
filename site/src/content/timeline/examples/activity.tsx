import { Timeline, TimelineItem } from '@celados/glaze/timeline'
import { For } from 'solid-js'

const events = [
	{
		label: 'Deployed to production',
		datetime: '2026-11-10T14:32',
		time: 'Today, 2:32 PM',
		description: 'Version 2.4.1 is live in every region.',
	},
	{
		label: 'Checks passed',
		datetime: '2026-11-10T14:20',
		time: 'Today, 2:20 PM',
		description: '312 tests and the bundle size budget.',
	},
	{
		label: 'Pull request merged',
		datetime: '2026-11-10T13:58',
		time: 'Today, 1:58 PM',
		description: 'Ada merged Cache search results into main.',
	},
]

export default function TimelineActivity() {
	return (
		<Timeline aria-label="Activity" style={{ width: '420px' }}>
			<For each={events}>{(event) => <TimelineItem {...event} />}</For>
		</Timeline>
	)
}
