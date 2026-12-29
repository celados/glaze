import type { StyleXStyles } from '@stylexjs/stylex'

import type { Color } from '../styles/color'
import type { ShapeName, SizeName } from '../styles/theme-names'

import { badgeStyles as s } from '../styles/badge.stylex'
import { colorStyles, isTinted } from '../styles/color'
import { shapeThemes, sizeThemes } from '../styles/theme-names'
import { bindStyleList } from './compose'

// `badge()`: the styles of each Badge part.

export type BadgeVariant = 'solid' | 'dot' | 'ghost'

export type BadgeOptions = {
	/**
	 * `solid`: a tint of the color behind the label. `dot`: an outline with a
	 * colored dot. `ghost`: the dot and its label alone, no outline and no side
	 * padding, for rows and tables where the label lines up with the column.
	 */
	variant?: BadgeVariant
	/**
	 * The accent: a status (`'danger'`, `'success'`, `'warning'`, `'info'`), an
	 * imported brand bundle (see `Color`), or `'accent'`, the app's accent
	 * (`brand.accent`, FF's #6B97FF unless a brand sets it) for marks like New
	 * that follow the brand color. Text never takes the color: it stays on the
	 * foreground (a `ghost` badge's on the surrounding text color), so contrast
	 * holds on every color. Omitted or `'gray'`, FF's neutral badge.
	 */
	color?: Color | 'accent'
	/** Radix's high contrast: the tint and the dot come from step 12. */
	highContrast?: boolean
	/**
	 * Pins the density step; omitted, the badge follows the region's size theme.
	 * A size theme passed among the extra styles still wins: extras compose
	 * last.
	 */
	size?: SizeName
	/**
	 * Pins the corners; omitted, the badge follows the region's shape theme. A
	 * shape theme passed among the extra styles still wins: extras compose last.
	 */
	shape?: ShapeName
	/**
	 * Allows long labels to wrap onto multiple lines instead of truncating with
	 * an ellipsis: relaxes the fixed height (`height: auto`, `minHeight:
	 * size.badgeHeight`), aligns the text to the start, and keeps the `dot`
	 * centered on the first line.
	 */
	wrap?: boolean
}

type BadgePart = 'root' | 'dot' | 'label'

/**
 * The ordered StyleX styles of each part, for composing two parts' looks on one
 * element (`badgeStyleList(options).root`). `badge()` is these lists through
 * `stylex.props`, the app's styles last.
 */
export function badgeStyleList(
	options: BadgeOptions = {},
): Record<BadgePart, StyleXStyles[]> {
	const dot = options.variant === 'dot'
	const ghost = options.variant === 'ghost'
	const filled = !dot && !ghost
	const accent = options.color === 'accent'
	const color = accent ? undefined : (options.color as Color | undefined)
	const tinted = !accent && isTinted(color)
	return {
		root: [
			options.size ? sizeThemes[options.size] : null,
			options.shape ? shapeThemes[options.shape] : null,
			s.root,
			options.wrap ? s.wrapRoot : null,
			dot ? s.dotRoot : null,
			ghost ? s.ghostRoot : null,
			...colorStyles(color, options.highContrast),
			filled && !tinted && !accent ? s.gray : null,
			filled && tinted ? s.tint : null,
			filled && accent ? s.accentTint : null,
		] as StyleXStyles[],
		dot: [
			s.dot,
			options.wrap ? s.dotWrap : null,
			accent ? s.dotAccent : tinted ? s.dotColor : s.dotGray,
		] as StyleXStyles[],
		label: [s.label, options.wrap ? s.labelWrap : null] as StyleXStyles[],
	}
}

/**
 * The Fluid Functionalism Badge look as part functions for any element. Options
 * apply once to every part; each part returns spreadable attributes (`class`,
 * `style`), and extra StyleX styles (or a `stylex.createTheme` theme) compose
 * after the part's own and win conflicts: `const b = badge({ color: 'info' });
 * <Link to="/x" {...b.root(s.link)}><span {...b.label()}>New</span></Link>`.
 * `dot` is for `variant: 'dot'` and `'ghost'`. The `Badge` component is a shell over this.
 */
export const badge = (options?: BadgeOptions) =>
	bindStyleList(badgeStyleList(options))
