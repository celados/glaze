import { colors, font, size } from '@celados/glaze/tokens.stylex'
import * as stylex from '@stylexjs/stylex'

/**
 * FF's page column and header values (its docs layout and home hero): a 680px
 * column, 48px down under 1024px (the floating menu button's row), 80px above
 * and below the content, 112px from 640px; the display title on FF's
 * `text-site-display` step (22px, 28px from 640px; 20px and 24px at compact
 * size), bold on a one-line box; the description in the body size, 8px under
 * it. Both follow the size setting, as FF's `--fs-site-*` do.
 */
export const pageHeader = stylex.create({
	column: {
		width: '100%',
		maxWidth: 680,
		marginInline: 'auto',
		marginTop: { default: 48, '@media (min-width: 1024px)': 0 },
		paddingTop: { default: 80, '@media (min-width: 640px)': 112 },
		paddingBottom: { default: 80, '@media (min-width: 640px)': 112 },
		boxSizing: 'border-box',
	},
	title: {
		margin: 0,
		color: colors.foreground,
		fontSize: { default: 22, '@media (min-width: 640px)': 28 },
		lineHeight: 1,
		letterSpacing: 'normal',
		fontVariationSettings: font.bold,
	},
	titleCompact: {
		fontSize: { default: 20, '@media (min-width: 640px)': 24 },
	},
	description: {
		margin: 0,
		color: colors.mutedForeground,
		fontSize: size.body,
		lineHeight: size.bodyLine,
	},
})
