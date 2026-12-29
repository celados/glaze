import * as stylex from '@stylexjs/stylex'

import { brand, colors, font, shape, size } from './tokens.stylex'

// Fluid Functionalism Badge (registry/default/badge.tsx): a 24px (compact 20px)
// label. `solid` is a 15% tint of the color (`brand.primary`, set by the
// instance's `color`) mixed into the page background behind foreground text;
// `dot` is a neutral outline with a colored dot; `ghost` is the dot and label alone. The text is the normal weight
// on the caption role (12/16, compact 11/14).
//
// Per-instance values go through a defineVars variable (brand.primary) set by
// the instance, never a dynamic style with a camelCase property:
// stylex.attrs() kebab-cases that style's inline variable, so the emitted rule
// never reads it.
export const badgeStyles = stylex.create({
	root: {
		boxSizing: 'border-box',
		display: 'inline-flex',
		alignItems: 'center',
		height: size.badgeHeight,
		paddingInline: size.badgePx,
		gap: size.badgeGap,
		borderRadius: shape.item,
		fontFamily: font.sans,
		fontSize: size.caption,
		fontVariationSettings: font.normal,
		lineHeight: size.captionLine,
		whiteSpace: 'nowrap',
		color: colors.foreground,
		// Shrinks to its box (a narrow table cell); the label ends in an ellipsis.
		minWidth: 0,
		maxWidth: '100%',
	},
	// `wrap`: relaxes the fixed height and nowrap so long labels wrap onto
	// multiple lines at phone width while keeping single-line height identical.
	wrapRoot: {
		alignItems: 'flex-start',
		height: 'auto',
		minHeight: size.badgeHeight,
		paddingBlock: `calc((${size.badgeHeight} - ${size.captionLine}) / 2)`,
		whiteSpace: 'normal',
		textAlign: 'start',
	},
	// `ghost`: the dot and its label alone, no outline and no side padding, in
	// the surrounding text color (FF sets no text color on ghost), so a muted
	// table cell keeps its label muted.
	ghostRoot: { paddingInline: 0, color: 'inherit' },
	// Gray takes the theme's neutral fill, so it matches the other neutral fills.
	gray: { backgroundColor: colors.accent },
	tint: {
		backgroundColor: `color-mix(in srgb, ${brand.primary} 15%, ${colors.background})`,
	},
	// `accent`: FF's app accent (`--fluid-accent`), Glaze's `brand.accent`, for
	// marks like New that follow the brand color.
	accentTint: {
		backgroundColor: `color-mix(in srgb, ${brand.accent} 15%, ${colors.background})`,
	},
	dotRoot: {
		borderWidth: 1,
		borderStyle: 'solid',
		borderColor: colors.border,
	},
	dot: {
		flexShrink: 0,
		width: size.badgeDot,
		height: size.badgeDot,
		borderRadius: 'calc(infinity * 1px)',
	},
	// Keeps the dot vertically centered on the first line of a wrapped label.
	dotWrap: {
		marginTop: `calc((${size.captionLine} - ${size.badgeDot}) / 2)`,
	},
	// Gray's dot uses the muted text color so it stays visible in both themes.
	dotGray: { backgroundColor: colors.mutedForeground },
	dotColor: { backgroundColor: brand.primary },
	dotAccent: { backgroundColor: brand.accent },
	// text-box needs a block container; the root is a flex container.
	// Clipped sideways only (`overflow-x: clip` keeps the trimmed label's
	// descenders, which `hidden` would cut), so a squeezed badge ends in an
	// ellipsis.
	label: {
		minWidth: 0,
		overflowX: 'clip',
		textOverflow: 'ellipsis',
		textBoxTrim: 'trim-both',
		textBoxEdge: 'cap alphabetic',
	},
	labelWrap: {
		overflowX: 'visible',
		textOverflow: 'clip',
		textBoxTrim: 'none',
		overflowWrap: 'break-word',
	},
})
