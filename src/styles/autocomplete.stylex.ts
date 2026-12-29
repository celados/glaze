import * as stylex from '@stylexjs/stylex'

import { frameMarker } from './control-frame.stylex'
import { colors, motion, size } from './tokens.stylex'

// What the Fluid autocomplete adds to the combobox's look (FF
// registry/default/autocomplete-core.tsx, craft.md#autocomplete at 80c6f1f):
//
// - Loading lives in the field: while `status="loading"` the leading glyph
//   crossfades to the loading glyph after a beat, so a fast answer never
//   flashes it (with no glyph the spinner takes a trailing slot, mounted after
//   the same beat).
// - The keyboard path into the list: a muted ↓ at the field's end while the
//   list is on show and nothing in it is highlighted. Its slot is kept while
//   hidden, so the field never changes width. Read from UI SDK's ARIA on the
//   input: `aria-expanded="true"` without `aria-activedescendant`.
// - One key slot per row: ↵ on the highlighted row (UI SDK's
//   `data-highlighted`), which Enter fills in. The slot is kept on every row,
//   so the hint never changes a row's width.

const tailwindEase = 'cubic-bezier(0.4, 0, 0.2, 1)'
// FF `delay-150`: the beat before the loading glyph shows. No delay token; a
// ratio of the moderate tier's CSS time (160ms).
const beat = () => `calc(${motion.moderateDuration} * 15 / 16)`
// FF's hint glyphs: 13px in a 16px slot (12px in 14px compact).
const hintGlyph = () => `max(12px, calc(${size.icon} - 3px))`
const listOnShow = `:has(> [data-frame-control][aria-expanded="true"]:not([aria-activedescendant]))`

/** Marks a suggestion row, so its key slot follows the row's highlight. */
export const autocompleteRowMarker = stylex.defineMarker()

export const autocompleteStyles = stylex.create({
	// FF's autocomplete is an input: Input's inline padding, not Combobox's.
	inset: { paddingInline: size.px },
	// The leading glyph and the loading glyph in one cell.
	iconSlot: {
		display: 'grid',
		flexShrink: 0,
		placeItems: 'center',
	},
	iconCell: { gridArea: '1 / 1' },
	// The glyph and the spinner trade places: out at once, in after the beat.
	fade: {
		transitionProperty: 'opacity',
		transitionDuration: motion.colorFade,
		transitionTimingFunction: tailwindEase,
	},
	waiting: { opacity: 0, transitionDelay: beat() },
	shown: {
		opacity: { default: 1, '@starting-style': 0 },
		transitionDelay: beat(),
	},
	// Drop the spinner from layout after the fade so its SVG loops stop at rest.
	hidden: {
		opacity: 0,
		display: 'none',
		transitionProperty: 'opacity, display',
		transitionBehavior: 'allow-discrete',
	},
	// The loading glyph at icon size, in the muted ink.
	spinner: {
		width: size.icon,
		height: size.icon,
		color: colors.mutedForeground,
	},
	// One hint slot (the field's ↓, a row's ↵): 16px (14px compact).
	keySlot: {
		display: 'flex',
		flexShrink: 0,
		alignItems: 'center',
		justifyContent: 'center',
		width: size.icon,
		height: size.icon,
		color: colors.mutedForeground,
	},
	// A row's slot sits at its end.
	rowKeySlot: { marginInlineStart: 'auto', color: 'inherit' },
	keyGlyph: {
		display: 'block',
		width: hintGlyph(),
		height: hintGlyph(),
		transitionProperty: 'opacity',
		transitionDuration: motion.colorFade,
		transitionTimingFunction: tailwindEase,
	},
	// The field's ↓: shown while the list is on show and nothing is
	// highlighted.
	downHint: {
		opacity: {
			default: 0,
			[stylex.when.ancestor(listOnShow, frameMarker)]: 1,
		},
	},
	// The row's ↵: shown on the highlighted row.
	enterHint: {
		opacity: {
			default: 0,
			[stylex.when.ancestor(':is([data-highlighted])', autocompleteRowMarker)]:
				1,
		},
	},
})
