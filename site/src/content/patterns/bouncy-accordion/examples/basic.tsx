import {
	IconCalendarClock,
	IconFileText,
	IconShieldCheck,
} from '@celados/glaze/icons'
import * as stylex from '@stylexjs/stylex'

import { BouncyAccordion } from '~/patterns/effects/bouncy-accordion'

const s = stylex.create({
	box: { width: '100%', maxWidth: 384 },
	icon: { width: 16, height: 16 },
})

export default function BouncyAccordionBasic() {
	return (
		<div {...stylex.props(s.box)}>
			<BouncyAccordion
				defaultValue="launch"
				items={[
					{
						id: 'brief',
						title: 'Release Brief',
						description:
							'Collect launch notes, owners, and risks in one compact handoff.',
						icon: <IconFileText {...stylex.props(s.icon)} />,
					},
					{
						id: 'launch',
						title: 'Launch Checklist',
						description:
							'Verify copy, links, analytics, rollback steps, and final approvals.',
						icon: <IconShieldCheck {...stylex.props(s.icon)} />,
					},
					{
						id: 'calendar',
						title: 'Rollout Calendar',
						description:
							'Plan announcements, staging checks, and quiet periods on one timeline.',
						icon: <IconCalendarClock {...stylex.props(s.icon)} />,
					},
				]}
			/>
		</div>
	)
}
