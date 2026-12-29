import { colors, font } from '@celados/glaze/tokens.stylex'
import * as stylex from '@stylexjs/stylex'

export const page = stylex.create({
	html: {
		backgroundColor: colors.background,
		color: colors.foreground,
		colorScheme: colors.scheme,
		fontFamily: font.sans,
		lineHeight: 1.5,
		WebkitFontSmoothing: 'antialiased',
	},
	body: { margin: 0 },
	// The `system` bundles leave `colors.scheme` unset (docs/theming.md): the
	// root asks for both schemes, so light-dark() follows the OS.
	system: { colorScheme: 'light dark' },
})
