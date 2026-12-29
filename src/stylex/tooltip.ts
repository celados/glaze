import type { StyleXStyles } from '@stylexjs/stylex'

import * as stylex from '@stylexjs/stylex'

import type { SizeName } from '../styles/theme-names'
import type { StyleArg, StyleProps } from './compose'

import { onPage } from '../styles/ground.stylex'
import { kbdStyles } from '../styles/kbd.stylex'
import { anchoredMotionStyles } from '../styles/popup.stylex'
import { sizeThemes } from '../styles/theme-names'
import { tooltipStyles as s } from '../styles/tooltip.stylex'
import { toSolid } from './compose'

// `@celados/glaze/stylex/tooltip`: the Fluid tooltip, one function per part,
// for UI SDK's Tooltip (`@celados/glaze/primitives/tooltip`). The raw styles
// are src/styles/tooltip.stylex.ts and the anchored popup motion
// (src/styles/popup.stylex.ts).
//
// The structure the selectors assume (the contract):
//
//   <TooltipContent {...content()}>       UI SDK's `role="tooltip"`
//     Save                                plain text
//     <TooltipShortcut {...shortcut()} /> optional: the root's `shortcut`
//   </TooltipContent>
//
// Glaze's `TooltipContent` draws the shortcut one cap per key (FF's KeyCaps in
// the inverted tone): `<TooltipShortcut render={(p) => <KeyCaps {...p}
// keys="mod+s" styles={list.shortcutCaps} capStyles={list.shortcutCap} />} />`.
//
// - States are UI SDK's attributes on the content: `data-side`,
//   `data-starting-style`, `data-ending-style` and `data-instant` (opened at
//   once after another tooltip: no enter). Enter and exit are CSS transitions
//   on those; UI SDK owns presence.
// - The content reads `--available-width` and `--transform-origin` and sets
//   none of UI SDK's own properties or variables.

export type TooltipStyleOptions = {
	/** Pins the label to one density step; omitted, the region's size theme. */
	size?: SizeName
}

type TooltipPart = 'content' | 'shortcut' | 'shortcutCaps' | 'shortcutCap'

/** The ordered StyleX styles of each part. */
export function tooltipStyleList(
	options: TooltipStyleOptions = {},
): Record<TooltipPart, StyleXStyles[]> {
	return {
		content: [
			...onPage,
			s.label,
			anchoredMotionStyles.fast,
			options.size ? sizeThemes[options.size] : null,
		] as StyleXStyles[],
		shortcut: [
			kbdStyles.cap,
			kbdStyles.capInverted,
			s.shortcut,
		] as StyleXStyles[],
		// KeyCaps in the bubble: the row of caps, and each cap's inverted tone.
		shortcutCaps: [s.shortcut] as StyleXStyles[],
		shortcutCap: [kbdStyles.capInverted] as StyleXStyles[],
	}
}

/** One part: `(...styles) => { class, style }`, the app's styles last. */
export type TooltipPartStyle = (...styles: StyleArg[]) => StyleProps

/**
 * The Fluid tooltip as part functions: `const t = tooltipStyle();
 * <TooltipContent {...t.content()}>Save<TooltipShortcut {...t.shortcut()}
 * /></TooltipContent>`. The enter and exit are CSS on UI SDK's presence
 * attributes; no motion function is needed.
 */
export function tooltipStyle(
	options?: TooltipStyleOptions,
): Record<TooltipPart, TooltipPartStyle> {
	const list = tooltipStyleList(options)
	return {
		content: (...styles) => toSolid(stylex.props(...list.content, ...styles)),
		shortcut: (...styles) => toSolid(stylex.props(...list.shortcut, ...styles)),
		shortcutCaps: (...styles) =>
			toSolid(stylex.props(...list.shortcutCaps, ...styles)),
		shortcutCap: (...styles) =>
			toSolid(stylex.props(...list.shortcutCap, ...styles)),
	}
}
