import * as stylex from '@stylexjs/stylex'

import { colors, font, scaling, size, typography } from './tokens.stylex'

// Fluid Functionalism's key cap (registry/default/lib/key-cap.tsx): one look for
// every keystroke, an 18px filled cap in the mono face with no outline, one
// cap per key (⌘ and K are two caps). `glyph` draws a symbol key (⌘ ⇧ ↵ ↑, no
// letter or digit) in the sans face, as FF's KeyCap does: the mono face draws
// ⌘ and the arrows smaller than its letters, the sans face at letter size.
// `capInverted` is the same cap on a dark
// surface (a tooltip). Menu and command shortcuts reuse it. Public as the
// `kbd()` / `kbdGroup()` style functions (solid/kbd).
//
// The cap is one look at every density and corner setting, as FF's: its
// radius is a literal `rounded-[2px]` and its type `var(--fs-micro, 11px)`,
// the micro role's default step, which no size setting redefines
// (key-cap.tsx:7, app/globals.css:427 at 6e9d7f7). So it reads neither
// `shape.*` nor the density-switched `size.footnote`: 2px corners and 11px type
// under compact, pill and sharp alike, scaled with `scaling` like every length.
export const kbdStyles = stylex.create({
	// The group: an outer <kbd> holding one cap per key.
	group: {
		display: 'inline-flex',
		flexShrink: 0,
		alignItems: 'center',
		gap: 2,
		margin: 0,
		verticalAlign: 'middle',
		fontFamily: font.mono,
	},
	cap: {
		display: 'inline-flex',
		flexShrink: 0,
		alignItems: 'center',
		justifyContent: 'center',
		boxSizing: 'border-box',
		height: size.commandCapSize,
		minWidth: size.commandCapSize,
		paddingInline: 4,
		borderRadius: `calc(2 * ${scaling.unit})`,
		backgroundColor: `color-mix(in oklab, ${colors.foreground} 8%, transparent)`,
		color: colors.mutedForeground,
		fontFamily: font.mono,
		fontSize: typography.fontSize2,
		lineHeight: 1,
	},
	glyph: { fontFamily: font.sans },
	capInverted: {
		backgroundColor: `color-mix(in oklab, ${colors.background} 15%, transparent)`,
		color: colors.background,
	},
})
