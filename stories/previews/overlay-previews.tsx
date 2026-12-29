import * as stylex from '@stylexjs/stylex'

import { BouncyAccordion } from '../../patterns/effects/bouncy-accordion'
import {
	IconFileText,
	IconShieldCheck,
	IconRadioTower,
	IconCalendarClock,
	IconPackageCheck,
	IconFolderKanban,
} from '../../src/components/icons'
import { previewStyles as s } from './overlay-previews.stylex'
export function BouncyAccordionPreview() {
	const items = [
		{
			id: 'brief',
			title: 'Release Brief',
			description:
				'Collect launch notes, owners, and risks in one compact handoff before the release window opens.',
			icon: <IconFileText {...stylex.attrs(s.icon)} />,
		},
		{
			id: 'launch',
			title: 'Launch Checklist',
			description:
				'Verify copy, links, analytics, rollback steps, and final approvals without leaving the queue.',
			icon: <IconShieldCheck {...stylex.attrs(s.icon)} />,
		},
		{
			id: 'campaign',
			title: 'Campaign Notes',
			description:
				'Keep channel-specific notes close to the task while preserving a calm collapsed list.',
			icon: <IconRadioTower {...stylex.attrs(s.icon)} />,
		},
		{
			id: 'calendar',
			title: 'Rollout Calendar',
			description:
				'Plan announcements, staging checks, reminders, and quiet periods around the same timeline.',
			icon: <IconCalendarClock {...stylex.attrs(s.icon)} />,
		},
		{
			id: 'ship',
			title: 'Ship Build',
			description:
				'Track the current artifact, deploy status, and final sign-off before marking the release complete.',
			icon: <IconPackageCheck {...stylex.attrs(s.icon)} />,
		},
		{
			id: 'archive',
			title: 'Archive Assets',
			description:
				'Move final copy, images, and source files into the campaign folder once the rollout is done.',
			icon: <IconFolderKanban {...stylex.attrs(s.icon)} />,
		},
	]
	return (
		<div {...stylex.attrs(s.accordionStage)}>
			<div {...stylex.attrs(s.accordionBox)}>
				<BouncyAccordion items={items} defaultValue="calendar" />
			</div>
		</div>
	)
}
