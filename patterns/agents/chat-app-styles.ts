import { colors, shape } from '@celados/glaze/tokens.stylex'
import * as stylex from '@stylexjs/stylex'
export const chatAppStyles = stylex.create({
	shell: {
		minHeight: 0,
		width: '100%',
		overflow: 'hidden',
		borderRadius: shape.panel,
		borderWidth: 1,
		borderStyle: 'solid',
		borderColor: colors.border,
		backgroundColor: colors.background,
	},
	marker: { display: 'none' },
	// The Fluid sidebar shell is `100svh` tall; inside the framed shell it fills it.
	fillShell: { height: '100%' },
})
