import {
	IconCalendarClock,
	IconEye,
	IconGitBranch,
	IconPin,
} from '@celados/glaze/icons'
import { createSignal } from 'solid-js'

import { OverflowActions } from '~/patterns/blocks/overflow-actions'

export default function OverflowActionsBasic() {
	const [expanded, setExpanded] = createSignal(false)
	return (
		<OverflowActions
			primaryActions={[
				{ id: 'preview', label: 'Preview', icon: <IconEye size={16} /> },
				{ id: 'pin', label: 'Pin', icon: <IconPin size={16} /> },
			]}
			overflowActions={[
				{ id: 'branch', label: 'Branch', icon: <IconGitBranch size={16} /> },
				{
					id: 'schedule',
					label: 'Schedule',
					icon: <IconCalendarClock size={16} />,
				},
			]}
			expanded={expanded()}
			onExpandedChange={setExpanded}
			openLabel="Open action rail"
			closeLabel="Collapse action rail"
		/>
	)
}
