import * as stylex from '@stylexjs/stylex'

import { danger } from './status.stylex'
import { colors, font, size } from './tokens.stylex'

// The six text roles of `text()`: a size and its line box from the density
// ladder (`size`), so a compact region steps every role down one notch.
export const textRoles = stylex.create({
	base: {
		margin: 0,
		fontFamily: font.sans,
		fontWeight: 'inherit',
		letterSpacing: 'normal',
		textTransform: 'none',
	},
	display: { fontSize: size.display, lineHeight: size.displayLine },
	heading: { fontSize: size.heading, lineHeight: size.headingLine },
	title: { fontSize: size.title, lineHeight: size.titleLine },
	subtitle: { fontSize: size.subtitle, lineHeight: size.subtitleLine },
	body: { fontSize: size.body, lineHeight: size.bodyLine },
	caption: { fontSize: size.caption, lineHeight: size.captionLine },
})

export const textWeights = stylex.create({
	normal: { fontVariationSettings: font.normal },
	semibold: { fontVariationSettings: font.semibold },
	bold: { fontVariationSettings: font.bold },
})

export const textTones = stylex.create({
	default: { color: colors.foreground },
	muted: { color: colors.mutedForeground },
	danger: { color: danger.text },
	inherit: { color: 'inherit' },
})
