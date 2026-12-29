import { Badge } from '@celados/glaze/badge'
import { colors } from '@celados/glaze/tokens.stylex'
import * as stylex from '@stylexjs/stylex'

const s = stylex.create({
	row: {
		display: 'flex',
		flexWrap: 'wrap',
		alignItems: 'center',
		gap: 16,
		color: colors.mutedForeground,
	},
})

// No outline, no side padding, the surrounding text color: for tables.
export default function BadgeGhost() {
	return (
		<div {...stylex.props(s.row)}>
			<Badge variant="ghost" color="success">
				Success
			</Badge>
			<Badge variant="ghost" color="info">
				Processing
			</Badge>
			<Badge variant="ghost">Pending</Badge>
			<Badge variant="ghost" color="danger">
				Failed
			</Badge>
		</div>
	)
}
