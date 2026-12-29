import { IconBell, IconX } from '@celados/glaze/icons'
import * as stylex from '@stylexjs/stylex'

import {
	ExpandableButton,
	ExpandableChip,
} from '~/patterns/effects/expandable-control'

const s = stylex.create({
	column: {
		display: 'flex',
		flexDirection: 'column',
		alignItems: 'center',
		gap: 24,
	},
	icon: { width: 16, height: 16 },
	actionIcon: { width: 14, height: 14, display: 'block' },
})

export default function ExpandableControlBasic() {
	return (
		<div {...stylex.props(s.column)}>
			<ExpandableButton
				icon={<IconBell {...stylex.props(s.icon)} />}
				label="Notifications"
			/>
			<ExpandableChip
				label="Solid"
				actionIcon={<IconX {...stylex.props(s.actionIcon)} />}
				actionLabel="Remove Solid"
			/>
		</div>
	)
}
