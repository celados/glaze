import type { StyleXStyles } from '@stylexjs/stylex'

import * as stylex from '@stylexjs/stylex'

import type { Color } from '../styles/color'
import type { SizeName } from '../styles/theme-names'
import type { StyleArg, StyleProps } from './compose'

import { colorStyles } from '../styles/color'
import { sizeThemes } from '../styles/theme-names'
import { toggleStyles as s } from '../styles/toggle.stylex'
import { buttonStyleList } from './button'
import { toSolid } from './compose'

// `@celados/glaze/stylex/toggle`: the Toggle look (FF's ghost Button that holds
// a pressed tint) and the ToggleGroup row, one function per part. The raw
// styles are src/styles/toggle.stylex.ts over the button recipe
// (`@celados/glaze/stylex/button`).
//
// The structure the selectors assume (the contract):
//
//   <ToggleGroup {...group()}>              optional; `data-slot="toggle-group"`
//     <Toggle {...toggle()}>                UI SDK's `<button aria-pressed>`,
//                                           `data-slot="toggle"`
//       <ToggleIcon {...icon()}>            optional, before the label
//         <Icon {...glyph()} />
//       </ToggleIcon>
//       <span {...label()}>Bold</span>      optional; without it, pass
//                                           `iconOnly` and an `aria-label`
//     </Toggle>
//   </ToggleGroup>
//
// - States are UI SDK's attributes on the toggle: `data-pressed`,
//   `data-disabled` (a toggle in a group is `aria-disabled`, which the button
//   recipe dims), and `data-orientation` on the group.
// - `leadingIcon` with an icon and a label (the icon side's padding tightens),
//   `iconOnly` with an icon alone (a square).
// - A group's `size` and `color` are themes on the group: its toggles inherit
//   them; a toggle's own options pin it.

export type ToggleVariant = 'ghost' | 'secondary'

export type ToggleStyleOptions = {
	/**
	 * `ghost` (default): transparent at rest, neutral selected tint under accent
	 * text while pressed. `secondary`: a secondary tile at rest that keeps the
	 * brand tint (`brand.softActive`), accent text and a 1px ring while pressed.
	 */
	variant?: ToggleVariant
	/** Pins one density step; omitted, the region's size theme applies. */
	size?: SizeName
	/**
	 * The accent of the pressed tint and text: a status (`'danger'`, `'success'`,
	 * `'warning'`, `'info'`), `'gray'` (ink) or an imported brand bundle.
	 * Omitted, the region's brand.
	 */
	color?: Color
	/** Radix's high contrast: step 12 for the pressed text. */
	highContrast?: boolean
	/** A square, glyph-only toggle. Name it with `aria-label`. */
	iconOnly?: boolean
	/** A glyph precedes the label: the start padding tightens (FF). */
	leadingIcon?: boolean
}

type TogglePart = 'toggle' | 'icon' | 'glyph' | 'label' | 'group'

/**
 * The ordered StyleX styles of each part, for composing two parts' looks on one
 * element (`toggleStyleList(options).toggle`). The style functions are these
 * lists through `stylex.props`, the app's styles last.
 */
export function toggleStyleList(
	options: ToggleStyleOptions = {},
): Record<TogglePart, StyleXStyles[]> {
	const variant = options.variant ?? 'ghost'
	const secondary = variant === 'secondary'
	return {
		toggle: [
			...buttonStyleList({
				variant,
				size: options.size,
				color: options.color,
				highContrast: options.highContrast,
				iconOnly: options.iconOnly,
				leadingIcon: options.leadingIcon,
			}).root,
			secondary ? s.secondary : s.toggle,
		],
		icon: [s.icon] as StyleXStyles[],
		glyph: buttonStyleList().icon,
		label: [s.label] as StyleXStyles[],
		group: [
			options.size ? sizeThemes[options.size] : null,
			...colorStyles(options.color, options.highContrast),
			s.group,
			secondary ? s.groupSecondary : null,
		] as StyleXStyles[],
	}
}

/** One part: `(...styles) => { class, style }`, the app's styles last. */
export type TogglePartStyle = (...styles: StyleArg[]) => StyleProps

/**
 * The Toggle look as part functions, one per element of the structure above.
 * Options apply to every part; each part takes extra StyleX styles (or a
 * `stylex.createTheme` theme), which compose after its own and win conflicts:
 *
 * `const t = toggleStyle({ leadingIcon: true }); <Toggle {...t.toggle()}>
 * <ToggleIcon {...t.icon()}><IconPin {...t.glyph()} /></ToggleIcon><span
 * {...t.label()}>Pin</span></Toggle>`
 */
export function toggleStyle(
	options?: ToggleStyleOptions,
): Record<TogglePart, TogglePartStyle> {
	const list = toggleStyleList(options)
	const bind =
		(part: TogglePart): TogglePartStyle =>
		(...styles) =>
			toSolid(stylex.props(...list[part], ...styles))
	return {
		toggle: bind('toggle'),
		icon: bind('icon'),
		glyph: bind('glyph'),
		label: bind('label'),
		group: bind('group'),
	}
}
