import type { StyleXStyles } from '@stylexjs/stylex'

import * as stylex from '@stylexjs/stylex'

import type { StyleArg } from './compose'

import { kbdStyles } from '../styles/kbd.stylex'
import { toSolid } from './compose'

/**
 * The ordered StyleX styles of each part (`cap`, `group`), for composing this
 * look with another on one element. `kbd()` and `kbdGroup()` are these lists
 * through `stylex.props`, the app's styles last.
 */
export function kbdStyleList(): Record<
	'cap' | 'capInverted' | 'glyph' | 'group',
	StyleXStyles[]
> {
	return {
		cap: [kbdStyles.cap],
		capInverted: [kbdStyles.cap, kbdStyles.capInverted],
		// A modifier after a cap's list: the sans face for a symbol key.
		glyph: [kbdStyles.glyph],
		group: [kbdStyles.group],
	}
}

/**
 * Whether a key is a symbol (⌘ ⇧ ↵ ↑: no letter or digit): FF's KeyCap draws
 * those in the sans face (`kbdGlyph()`), letters and names in the mono face.
 */
export const isGlyphKey = (key: string) => !/[a-z0-9]/i.test(key)

/**
 * One Fluid Functionalism key cap as spreadable attributes (`class`, `style`):
 * `<kbd {...kbd()}>K</kbd>`. FF draws one cap per key, so a combination is a
 * `kbdGroup()` holding a cap per key: `<kbd {...kbdGroup()}><kbd
 * {...kbdGlyph()}>⌘</kbd><kbd {...kbd()}>K</kbd></kbd>`. Extra StyleX styles
 * compose after the recipe and win conflicts.
 */
export const kbd = (...styles: StyleArg[]) =>
	toSolid(stylex.props(...kbdStyleList().cap, ...styles))

/**
 * The same cap on a dark surface (a tooltip, a toast, a primary button): a
 * light tint with the page color as its ink. `<kbd {...kbdInverted()}>⌘</kbd>`.
 */
export const kbdInverted = (...styles: StyleArg[]) =>
	toSolid(stylex.props(...kbdStyleList().capInverted, ...styles))

/**
 * A cap for a symbol key (⌘ ⇧ ⌥ ↵ ↑ ↓, `isGlyphKey`): the same cap in the sans
 * face, which draws these at letter size where the mono face draws them small.
 * On a dark surface: `kbdInverted(kbdStyleList().glyph)`.
 */
export const kbdGlyph = (...styles: StyleArg[]) =>
	toSolid(stylex.props(...kbdStyleList().cap, kbdStyles.glyph, ...styles))

/** The row that holds a combination's caps (an outer `<kbd>`). */
export const kbdGroup = (...styles: StyleArg[]) =>
	toSolid(stylex.props(...kbdStyleList().group, ...styles))
