import type { StyleXStyles } from '@stylexjs/stylex'

import * as stylex from '@stylexjs/stylex'

import type { Color } from '../styles/color'
import type { ShapeName, SizeName } from '../styles/theme-names'
import type { StyleArg } from './compose'

import { buttonMarker } from '../styles/button-vars.stylex'
import { buttonStyles as s } from '../styles/button.stylex'
import { colorStyles } from '../styles/color'
import { shapeThemes, sizeThemes } from '../styles/theme-names'
import { bindStyleList } from './compose'

// `@celados/glaze/stylex/button`: the Fluid Functionalism Button look as part
// functions (`buttonStyle`), ordered StyleX lists (`buttonStyleList`), and root
// sugar (`button`). The raw styles live in `src/styles/button.stylex.ts`.
//
// The structure the selectors assume (the contract):
//
//   <Button {...root()}>                       `inline-flex`, `data-slot="button"`
//     <Icon {...icon()} aria-hidden="true" />  optional leading glyph
//     <span {...label()}>Save</span>           optional label (omit with `iconOnly`)
//     <Icon {...icon()} aria-hidden="true" />  optional trailing glyph
//     <KeyCaps keys="mod+s" capStyles={list.shortcutCap} aria-hidden="true" />
//   </Button>
//
// - The root is a centered `inline-flex` row with `size.buttonGap`, so bare
//   glyph + text children align on one axis even without the `icon` or `label`
//   parts.
// - `::before` draws the 1px press-collapse surface; `::after` draws the 44px
//   coarse-pointer hit area at rest and FF's CSS loading spinner while
//   `aria-busy="true"` (unless `busyContent` is set).
//   Its text and element children fade out (the children through `reset.css`).
// - `leadingIcon` / `trailingIcon` tighten the matching side's padding by 4px
//   on boxed (non-`link`, non-`iconOnly`) buttons.

export type ButtonVariant =
	| 'primary'
	| 'secondary'
	| 'tertiary'
	| 'ghost'
	| 'destructive'
	| 'inverse'
	| 'link'

/**
 * Button size: the two density steps (`'compact'` 28px, `'default'` 36px) plus
 * `'large'` (44px tall, 20px inline padding, 15px label, 10px radius under
 * `rounded`) for primary marketing calls to action.
 */
export type ButtonSize = SizeName | 'large'

export type ButtonStyleOptions = {
	/**
	 * Default `primary`. `destructive` is a red wash under red text (FF), for an
	 * action that deletes or discards; it keeps Tailwind's reds in every brand.
	 * `inverse` is FF's dark-mode primary in every mode, for one action on a dark
	 * surface. `link` is text only: no surface, padding or height.
	 */
	variant?: ButtonVariant
	/**
	 * Pins the button size: `'compact'` (28px), `'default'` (36px), or `'large'`
	 * (44px tall, 20px inline padding, 15px label for a marketing call to
	 * action). Omitted, the region's size theme applies. Extra styles still win:
	 * extras compose last.
	 */
	size?: ButtonSize
	/**
	 * Pins the corners; omitted, the region's shape theme applies. A shape theme
	 * passed among the extra styles still wins: extras compose last.
	 */
	shape?: ShapeName
	/** A square, glyph-only button. Give the element an `aria-label`. */
	iconOnly?: boolean
	/** A glyph precedes the label: its side's padding tightens by 4px (FF). */
	leadingIcon?: boolean
	/**
	 * A glyph, count or key caps follow the label: its side's padding tightens
	 * by 4px (FF).
	 */
	trailingIcon?: boolean
	/** Pressed colors at rest, e.g. while the button's menu is open. */
	active?: boolean
	/**
	 * The busy state is the button's own content (a label that swaps to
	 * "Saving…", a progress ring), so `aria-busy` keeps the content as it is
	 * and the button draws no spinner.
	 */
	busyContent?: boolean
	/**
	 * The accent of the `primary` fill and the `link` text: a status (`'danger'`,
	 * `'success'`, `'warning'`, `'info'`), `'gray'` (ink, FF's own look, for an
	 * ink button beside brand buttons) or an imported brand bundle
	 * (`blue.system`). Omitted, the region's brand. The other variants stay
	 * neutral, as in FF.
	 */
	color?: Color
	/** Radix's high contrast: a step-12 fill with step-1 text, step-12 link text. */
	highContrast?: boolean
	/**
	 * Allows long labels to wrap onto multiple lines at narrow widths instead of
	 * truncating on one line: relaxes `white-space: nowrap` and the fixed height
	 * (`height: auto`, `minHeight: size.control`), keeps text start-aligned, and
	 * lets the button shrink to fit its container.
	 */
	wrap?: boolean
}

const variants = {
	primary: [s.primary, s.primaryActive],
	secondary: [s.secondary, s.secondaryActive],
	tertiary: [s.tertiary, s.tertiaryActive],
	ghost: [s.ghost, s.ghostActive],
	destructive: [s.destructive, s.destructiveActive],
	inverse: [s.inverse, s.inverseActive],
	link: [s.link, s.linkActive],
} as const

/**
 * One extra argument of `button()` / `buttonStyle()`: a StyleX style, or a
 * theme from `stylex.createTheme(group, {...})`, whose class lands on the
 * element so its variables rescope that one button (e.g. a `brand` theme with
 * `primary`).
 */
export type ButtonStyle = StyleArg

type ButtonPart = 'root' | 'label' | 'icon' | 'shortcutCap'

const solidCapVariants = new Set<ButtonVariant>([
	'primary',
	'inverse',
	'destructive',
])

/**
 * The ordered StyleX styles of each Button part, for composing two parts' looks
 * on one element (`buttonStyleList(options).root`). `buttonStyle()` and
 * `button()` are these lists through `stylex.props`, the app's styles last.
 */
export function buttonStyleList(
	options: ButtonStyleOptions = {},
): Record<ButtonPart, StyleXStyles[]> {
	const variant = options.variant ?? 'primary'
	const [base, forced] = variants[variant]
	const boxed = variant !== 'link'
	const large = options.size === 'large'
	return {
		root: [
			buttonMarker,
			options.size && options.size !== 'large'
				? sizeThemes[options.size]
				: null,
			options.shape ? shapeThemes[options.shape] : null,
			...colorStyles(options.color, options.highContrast),
			s.root,
			large ? s.large : null,
			boxed && options.iconOnly ? s.iconOnly : null,
			boxed && !options.iconOnly && options.leadingIcon ? s.leadingPad : null,
			boxed && !options.iconOnly && options.trailingIcon ? s.trailingPad : null,
			base,
			options.active ? forced : null,
			options.busyContent ? s.busyContent : null,
			options.wrap && !options.iconOnly ? s.wrap : null,
			boxed && !options.iconOnly && options.wrap ? s.wrapBoxed : null,
		] as StyleXStyles[],
		label: [
			s.label,
			boxed ? null : s.labelLink,
			options.wrap ? s.labelWrap : null,
		] as StyleXStyles[],
		icon: [s.icon] as StyleXStyles[],
		shortcutCap: [
			s.shortcutCap,
			solidCapVariants.has(variant) ? s.shortcutCapSolid : null,
		] as StyleXStyles[],
	}
}

/**
 * The Fluid Functionalism Button look as part functions (`root`, `label`,
 * `icon`, `shortcutCap`), for composing a button over `@ui-sdk/solid/button`,
 * a trigger (`MenuTrigger`, `PopoverTrigger`), or an `<a>` / router link:
 *
 * `const b = buttonStyle({ variant: 'secondary', leadingIcon: true })`
 * `<a href="/settings" {...b.root()}><IconSettings {...b.icon()} aria-hidden="true" /><span {...b.label()}>Settings</span></a>`
 */
export const buttonStyle = (options?: ButtonStyleOptions) =>
	bindStyleList(buttonStyleList(options))

/**
 * Root sugar for `buttonStyle(options).root(...styles)`: spreadable `class` and
 * `style` for a native `<button>`, an `<a>`, a router link, or a UI SDK trigger
 * (`MenuTrigger`, `PopoverTrigger`, `DialogTrigger`). Because the root is a
 * centered `inline-flex` row with `size.buttonGap`, bare glyph + label children
 * align automatically. While the button is `aria-busy`, `@celados/glaze/reset.css`
 * hides the elements you put in it, so the spinner stands alone. For the full structured button (leading/trailing icons,
 * shortcut keycaps, loading state, async `onClick`), prefer `<Button>` from
 * `@celados/glaze/button`.
 */
export const button = (
	options?: ButtonStyleOptions,
	...styles: ButtonStyle[]
) => stylex.props(...buttonStyleList(options).root, ...styles)
