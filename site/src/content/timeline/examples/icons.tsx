import {
	IconGitPullRequest,
	IconPackageCheck,
	IconRocket,
} from '@celados/glaze/icons'
import { Timeline, TimelineItem } from '@celados/glaze/timeline'

export default function TimelineIcons() {
	return (
		<Timeline aria-label="Release" style={{ width: '420px' }}>
			<TimelineItem
				label="Released"
				time="Nov 10"
				icon={IconRocket}
				status="complete"
			/>
			<TimelineItem
				label="Packaged"
				time="Nov 9"
				icon={IconPackageCheck}
				status="complete"
			/>
			<TimelineItem
				label="Merged"
				time="Nov 8"
				icon={IconGitPullRequest}
				status="complete"
			/>
		</Timeline>
	)
}
