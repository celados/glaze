import { colors } from '@celados/glaze/tokens.stylex'
import * as stylex from '@stylexjs/stylex'

// The frames the banner cases draw around content: the reference writes
// `1px solid var(--border)`, which is `colors.border` here.
export const contentFixtureStyles = stylex.create({
	frame: {
		overflow: 'hidden',
		borderRadius: 12,
		borderWidth: 1,
		borderStyle: 'solid',
		borderColor: colors.border,
	},
	framedBlock: {
		margin: 0,
		padding: 16,
		borderWidth: 1,
		borderStyle: 'solid',
		borderColor: colors.border,
		borderRadius: 12,
	},
	plainBlock: { margin: 0, padding: 16 },
})
