import { colors } from '@celados/glaze/tokens.stylex'
import * as stylex from '@stylexjs/stylex'

export const shell = stylex.create({
	root: { colorScheme: 'light dark' },
	body: {
		minHeight: '100vh',
		padding: 32,
		color: colors.foreground,
		backgroundColor: colors.background,
	},
	row: { display: 'flex', alignItems: 'center', gap: 16, marginBlock: 24 },
})
