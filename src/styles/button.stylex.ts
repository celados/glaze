import * as stylex from '@stylexjs/stylex'

import { buttonMarker, buttonVars as v } from './button-vars.stylex'
import {
	brand,
	colors,
	font,
	motion,
	shape,
	size,
	spacing,
	typography,
} from './tokens.stylex'

const canHover = '@media (hover: hover) and (pointer: fine)'
const coarse = '@media (pointer: coarse)'

// Fluid Functionalism Button (registry/radix/button.tsx) as a multi-part StyleX
// recipe (`@celados/glaze/stylex/button`, composed by `<Button>` in
// `@celados/glaze/button`). Press effect: the surface (`::before`) sits 1px
// inside the button and a same-color spread fills it back to the full bounds;
// pressing collapses the spread, shrinking the surface by exactly 1px per side
// at any width.
//
// Layout: the root is a centered inline-flex row spaced by `size.buttonGap`,
// matching FF's Button, so glyphs, labels and keycaps align on one axis by
// default (including bare glyph + text children on `button()`). The `label`
// part trims its cap box (`text-box: trim-both cap alphabetic`) and truncates
// horizontally without clipping descenders.

// `brand.primary` is unset (guaranteed-invalid) unless an app brand sets it,
// so the primary fill falls back to FF's ink, resolved on the button itself.
const mix = (amount: string) =>
	`color-mix(in oklab, ${v.primary} ${amount}, ${colors.background})`
// Pressed: a ground's proven fill (`brand.primaryActive`); unset, FF's 80%.
const pressedFill = () => stylex.firstThatWorks(brand.primaryActive, mix('80%'))
const colorTransition =
	'color, background-color, border-color, outline-color, text-decoration-color, fill, stroke'
const tailwindEase = 'cubic-bezier(0.4, 0, 0.2, 1)'
// `inverse`: FF's dark-theme primary (ink #F5F5F5 on #171717) in every mode,
// for one action on a dark surface (imagery, a dark brand band) where
// retheming the region with themes.dark would flip everything else in it.
const inverseInk = '#F5F5F5'
const inverseOn = '#171717'
const inverseMix = (amount: string) =>
	`color-mix(in oklab, ${inverseInk} ${amount}, ${inverseOn})`
// The loading glyph, drawn by the button itself (`::after`) so every busy
// button shows it, whatever its content: UI SDK's Button sets `aria-busy`
// while the Promise its press returned runs, and `<Button loading>` sets the
// same attribute. At rest on coarse pointers (`@media (pointer: coarse)`), the
// same `::after` expands the hit area to 44px (WCAG 2.5.8, matching
// `touch.target`); while busy, presses are ignored anyway so `::after` switches
// to FF's Spinner (src/styles/spinner.stylex.ts) in CSS alone: no image
// resource can be blocked by Content-Security-Policy, and forced colors draw it
// in CanvasText over a Canvas surface.
const lap = () => motion.spinnerDuration
const lapReduced = () => `calc(${motion.spinnerDuration} * 2)`
const spinnerEase = 'cubic-bezier(0.65, 0, 0.35, 1)'
const turn = stylex.keyframes({ to: { transform: 'rotate(360deg)' } })
const breathe = stylex.keyframes({
	'0%, 100%': { [v.arc]: '14deg' },
	'50%': { [v.arc]: '107deg' },
})
const spinnerArcs = () =>
	`repeating-conic-gradient(from calc(90deg - ${v.arc} / 2), #000 0 ${v.arc}, #0000 calc(${v.arc} + 4deg) 180deg)`
const reducedMotion = '@media (prefers-reduced-motion: reduce)'
// Forced colors repaint the label (Chromium ignores a transparent text fill
// there) and would paint the spinner in the surface's own system color. A
// busy button opts out of the adjustment (it inherits to the label and the
// pseudo-elements) and draws itself in system colors: the surface Canvas,
// the spinner CanvasText.
const forced = '@media (forced-colors: active)'
// `destructive`: FF's red wash under red text, in Tailwind's red scale (the
// values FF falls back to): a red-500 wash with a red-700 label in light, a
// red-400 label in dark. light-dark() follows the region's color-scheme.
const red500 = 'oklch(63.7% 0.237 25.331)'
const redWash = (light: string, dark: string) =>
	`light-dark(color-mix(in oklab, ${red500} ${light}, transparent), color-mix(in oklab, ${red500} ${dark}, transparent))`
const destructiveRest = redWash('15%', '20%')
const destructiveHover = redWash('25%', '30%')
const busy = '[aria-busy="true"]'
const ariaDisabled = '[aria-disabled="true"]'
const restOpacity = {
	default: 1,
	':disabled': { default: 0.5, [busy]: 1 },
	[ariaDisabled]: { default: 0.5, [busy]: 1 },
}
// An `aria-disabled` button keeps its pointer events (a tooltip on it still
// opens; UI SDK's button ignores its presses), so hover and press looks skip it.
// A loading (`aria-busy`) button holds its rest fill: it is working, so the
// pointer changes nothing on it.
const hover = ':hover:not([aria-disabled=true],[aria-busy=true])'
// A button whose popup is open holds the pressed look: the pointer has left it
// for the popup, so :active cannot. A dialog is not such a popup: it covers
// its trigger rather than hanging from it.
// Written short: each selector repeats in every variant's compiled rules, and the
// button's CSS has a size budget (scripts/verify-consumers.mjs).
const active =
	':is(:active,[aria-expanded=true][aria-haspopup]:not([aria-haspopup=dialog],[aria-haspopup=false])):not([aria-disabled=true],[aria-busy=true])'
const touchInset = 'min(0px, calc((100% - 44px) / 2))'

export const buttonStyles = stylex.create({
	root: {
		position: 'relative',
		isolation: 'isolate',
		display: 'inline-flex',
		alignItems: 'center',
		justifyContent: 'center',
		gap: size.buttonGap,
		flexShrink: 0,
		height: size.control,
		paddingBlock: 0,
		paddingInline: size.buttonPx,
		margin: 0,
		borderWidth: 0,
		borderStyle: 'solid',
		borderRadius: shape.button,
		backgroundColor: 'transparent',
		fontFamily: font.sans,
		fontSize: size.text,
		lineHeight: size.bodyLine,
		letterSpacing: 'inherit',
		whiteSpace: 'nowrap',
		textDecoration: 'none',
		cursor: { default: 'pointer', [ariaDisabled]: 'default' },
		outline: 'none',
		userSelect: 'none',
		// Loading: the label fades out in place with the element children
		// (FF's opacity-0 row), so the width never changes, and the button's
		// own spinner (`::after`) paints in their place in the variant color.
		color: { default: v.fg, [busy]: 'transparent' },
		transitionProperty: colorTransition,
		transitionDuration: '80ms',
		transitionTimingFunction: tailwindEase,
		[v.shadowDuration]: { default: '180ms', [active]: '80ms' },
		boxShadow: {
			default: null,
			':focus-visible': `0 0 0 1px ${brand.focusRing}`,
		},
		// A loading button is disabled too, but stays at full strength: aria-busy
		// marks it as working, not unavailable. Its content (glyphs, label,
		// keycaps, a count chip: FF's whole content row) fades out in place
		// beside the transparent text, keeping its boxes and its names. Glaze's
		// own parts read `contentOpacity`; a style cannot reach the elements an
		// app puts in the button, so `reset.css` reads the named variable for
		// them. Every button sets both, so neither leaks in from outside.
		opacity: restOpacity,
		[v.contentOpacity]: { default: '1', [busy]: '0' },
		'--glaze-busy-content': { default: 'initial', [busy]: 0 },
		forcedColorAdjust: {
			default: null,
			[busy]: { default: null, [forced]: 'none' },
		},
		// A native `disabled` button takes no pointer; an `aria-disabled` one
		// keeps it for a tooltip that says why, with the default cursor.
		pointerEvents: { default: 'auto', ':disabled': 'none' },
		'::before': {
			content: '""',
			position: 'absolute',
			inset: 1,
			zIndex: -1,
			borderRadius: 'inherit',
			backgroundColor: {
				default: v.bg,
				[busy]: { default: null, [forced]: 'Canvas' },
			},
			boxShadow: {
				default: `0 0 0 ${v.ring} ${v.ringColor}, inset 0 0 0 ${v.inset} ${v.ringColor}`,
				[busy]: { default: null, [forced]: 'none' },
			},
			transitionProperty: 'box-shadow, background-color',
			transitionDuration: `${v.shadowDuration}, 80ms`,
			transitionTimingFunction: 'cubic-bezier(0.23, 1, 0.32, 1), ease',
			pointerEvents: 'none',
		},
		// Shared `::after`: 44px touch target on coarse pointers at rest, CSS
		// spinner while `[aria-busy="true"]`.
		'::after': {
			content: { default: 'none', [coarse]: '""', [busy]: '""' },
			position: 'absolute',
			inset: { default: touchInset, [busy]: 0 },
			boxSizing: 'border-box',
			width: { default: 'auto', [busy]: `calc(${size.icon} * 0.875)` },
			height: { default: 'auto', [busy]: `calc(${size.icon} * 0.875)` },
			margin: { default: 0, [busy]: 'auto' },
			borderWidth: { default: 0, [busy]: `calc(${size.icon} * 0.09375)` },
			borderStyle: { default: 'none', [busy]: 'solid' },
			borderColor: {
				default: 'transparent',
				[busy]: { default: v.fg, [forced]: 'CanvasText' },
			},
			borderRadius: { default: 0, [busy]: '50%' },
			maskImage: { default: 'none', [busy]: spinnerArcs() },
			animationName: { default: 'none', [busy]: `${turn}, ${breathe}` },
			animationDuration: {
				default: null,
				[busy]: { default: lap(), [reducedMotion]: lapReduced() },
			},
			animationTimingFunction: spinnerEase,
			animationIterationCount: 'infinite',
			pointerEvents: { default: 'auto', [busy]: 'none' },
		},
	},
	// Marketing CTA step above default: 44px tall, 20px inline padding (16px on
	// an icon side), 8px gap, 15px / 22px label, 18px icon, and 10px radius under
	// `rounded` (22px capsule under `pill`, 1px under `sharp`). Derived from
	// `spacing`, `typography` and `shape` tokens so every length follows
	// `scaling.unit` and overrides an enclosing `sizes.compact` region without
	// self-referencing `size.*` variables.
	large: {
		[size.control]: `calc(${spacing.space7} + ${spacing.space1})`,
		[size.buttonPx]: `calc(${spacing.space4} + ${spacing.space1})`,
		[size.buttonIconPx]: spacing.space4,
		[size.buttonGap]: spacing.space2,
		[size.text]: `calc((${typography.fontSize5} + ${typography.fontSize6}) / 2)`,
		[size.bodyLine]: typography.lineHeight6,
		[size.icon]: `calc(${spacing.space4} + ${spacing.space1} / 2)`,
		borderRadius: `calc((${shape.button} + ${shape.container}) / 2)`,
	},
	// FF: a glyph or trailing shortcut sits 4px closer to its edge than text.
	leadingPad: { paddingInlineStart: size.buttonIconPx },
	trailingPad: { paddingInlineEnd: size.buttonIconPx },
	// A square, glyph-only button. FF's icon sizes set no type role, so the
	// button keeps its context's font size and line height.
	iconOnly: {
		gap: 'normal',
		width: size.control,
		paddingInline: 0,
		fontSize: 'inherit',
		lineHeight: 'inherit',
	},

	primary: {
		[v.primary]: stylex.firstThatWorks(brand.primary, colors.foreground),
		[v.fg]: stylex.firstThatWorks(brand.primaryForeground, colors.background),
		// Branded, hover is the scale's step 10; unset, FF's 90% ink.
		[v.bg]: {
			default: v.primary,
			[hover]: {
				default: null,
				[canHover]: stylex.firstThatWorks(brand.primaryHover, mix('90%')),
			},
			[active]: { default: pressedFill(), [canHover]: pressedFill() },
		},
		[v.ringColor]: {
			default: v.primary,
			[hover]: {
				default: null,
				[canHover]: stylex.firstThatWorks(brand.primaryHover, mix('90%')),
			},
			[active]: { default: pressedFill(), [canHover]: pressedFill() },
		},
		[v.ring]: { default: '1px', [active]: '0px' },
	},
	secondary: {
		[v.fg]: colors.foreground,
		[v.bg]: {
			default: colors.tint,
			[hover]: { default: null, [canHover]: colors.tintHover },
			[active]: { default: colors.tint, [canHover]: colors.tint },
		},
		[v.ringColor]: {
			default: colors.tint,
			[hover]: { default: null, [canHover]: colors.tintHover },
			[active]: { default: colors.tint, [canHover]: colors.tint },
		},
		[v.ring]: { default: '1px', [active]: '0px' },
	},
	// The border ring is an outer 1px shadow at rest that hands off to an inset
	// 1px shadow when pressed, so the ring moves inward with the surface.
	tertiary: {
		[v.fg]: colors.foreground,
		[v.bg]: {
			default: 'transparent',
			[hover]: { default: null, [canHover]: colors.hover },
			[active]: { default: colors.active, [canHover]: colors.active },
		},
		[v.ringColor]: colors.border,
		[v.ring]: { default: '1px', [active]: '0px' },
		[v.inset]: { default: '0px', [active]: '1px' },
	},
	ghost: {
		[v.fg]: {
			default: colors.mutedForeground,
			[hover]: { default: null, [canHover]: colors.foreground },
		},
		[v.bg]: {
			default: 'transparent',
			[hover]: { default: null, [canHover]: colors.hover },
			[active]: { default: colors.active, [canHover]: colors.active },
		},
		[v.ringColor]: {
			default: 'transparent',
			[hover]: { default: null, [canHover]: colors.hover },
			[active]: { default: colors.active, [canHover]: colors.active },
		},
		[v.ring]: { default: '1px', [active]: '0px' },
	},
	// FF's destructive: shadcn's red wash under red text, a step stronger (15%
	// at rest, 25% on hover; 20/30 in dark). Pressing returns to the rest wash.
	destructive: {
		[v.fg]: 'light-dark(oklch(50.5% 0.213 27.518), oklch(70.4% 0.191 22.216))',
		[v.bg]: {
			default: destructiveRest,
			[hover]: { default: null, [canHover]: destructiveHover },
			[active]: { default: destructiveRest, [canHover]: destructiveRest },
		},
		[v.ringColor]: {
			default: destructiveRest,
			[hover]: { default: null, [canHover]: destructiveHover },
			[active]: { default: destructiveRest, [canHover]: destructiveRest },
		},
		[v.ring]: { default: '1px', [active]: '0px' },
	},
	inverse: {
		[v.fg]: inverseOn,
		[v.bg]: {
			default: inverseInk,
			[hover]: { default: null, [canHover]: inverseMix('90%') },
			[active]: { default: inverseMix('80%'), [canHover]: inverseMix('80%') },
		},
		[v.ringColor]: {
			default: inverseInk,
			[hover]: { default: null, [canHover]: inverseMix('90%') },
			[active]: { default: inverseMix('80%'), [canHover]: inverseMix('80%') },
		},
		[v.ring]: { default: '1px', [active]: '0px' },
	},
	// FF's CardButton `link` (registry/default/card.tsx): ink text, underline
	// on hover, no padding or fixed height, no surface.
	link: {
		// Branded, accent text (step 11); unset, FF's ink.
		[v.fg]: stylex.firstThatWorks(brand.text, colors.foreground),
		[v.bg]: 'transparent',
		[v.ringColor]: 'transparent',
		[v.ring]: '0px',
		height: 'auto',
		paddingInline: 0,
		textDecoration: {
			default: 'none',
			[hover]: { default: null, [canHover]: 'underline' },
		},
		textUnderlineOffset: 4,
	},
	// Forced-active (`active`): pressed colors at full size; the geometric
	// press-collapse still reacts on top.
	primaryActive: {
		[v.bg]: mix('80%'),
		[v.ringColor]: mix('80%'),
	},
	secondaryActive: {
		[v.bg]: colors.tint,
		[v.ringColor]: colors.tint,
	},
	tertiaryActive: {
		[v.bg]: colors.active,
	},
	ghostActive: {
		[v.bg]: colors.active,
		[v.ringColor]: colors.active,
	},
	destructiveActive: {
		[v.bg]: destructiveRest,
		[v.ringColor]: destructiveRest,
	},
	inverseActive: {
		[v.bg]: inverseMix('80%'),
		[v.ringColor]: inverseMix('80%'),
	},
	linkActive: {
		textDecoration: 'underline',
	},

	// The text label (`<span>` inside the flex root): trimmed to its cap box on
	// boxed buttons (FF), and clipped sideways only (`overflow-x: clip` keeps
	// descenders and diacritics visible where `overflow: hidden` would cut them).
	label: {
		opacity: v.contentOpacity,
		minWidth: 0,
		overflowX: 'clip',
		overflowY: 'visible',
		textOverflow: 'ellipsis',
		textBoxTrim: 'trim-both',
		textBoxEdge: 'cap alphabetic',
	},
	// `wrap`: relaxes nowrap and fixed height so long labels wrap cleanly at
	// narrow widths while single-line buttons keep their exact control height.
	wrap: {
		justifyContent: 'flex-start',
		flexShrink: 1,
		maxWidth: '100%',
		whiteSpace: 'normal',
		textAlign: 'start',
	},
	wrapBoxed: {
		height: 'auto',
		minHeight: size.control,
		paddingBlock: `calc((${size.control} - ${size.bodyLine}) / 2)`,
	},
	// Link buttons keep the full line box as their hit area and inherit the
	// root's hover underline cleanly across flex items.
	labelLink: {
		textBoxTrim: 'none',
		textDecoration: 'inherit',
	},
	labelWrap: {
		overflowX: 'visible',
		textOverflow: 'clip',
		textBoxTrim: 'none',
		overflowWrap: 'break-word',
	},

	// A glyph inside the button: FF's icon size and the hover stroke cue, read
	// from the button's own :hover through its marker.
	icon: {
		opacity: v.contentOpacity,
		display: 'block',
		flexShrink: 0,
		width: size.icon,
		height: size.icon,
		strokeWidth: {
			default: 1.5,
			[stylex.when.ancestor(hover, buttonMarker)]: {
				default: null,
				[canHover]: 2,
			},
		},
		transitionProperty: 'stroke-width',
		transitionDuration: '80ms',
		transitionTimingFunction: tailwindEase,
	},

	// Keycaps on filled or tinted variants (`primary`, `inverse`, `destructive`)
	// read from the button's own foreground variable (`v.fg`), so contrast holds
	// across light/dark modes, `inverse`, and light brand primaries.
	shortcutCap: { opacity: v.contentOpacity },
	shortcutCapSolid: {
		backgroundColor: `color-mix(in oklab, ${v.fg} 15%, transparent)`,
		color: v.fg,
	},

	// `button({ busyContent: true })`: a control whose busy state is its own
	// content keeps the variant color under aria-busy and draws no spinner
	// while keeping the coarse-pointer 44px hit area.
	busyContent: {
		color: v.fg,
		opacity: restOpacity,
		[v.contentOpacity]: '1',
		'--glaze-busy-content': 'initial',
		forcedColorAdjust: null,
		'::after': {
			content: { default: 'none', [coarse]: '""' },
			inset: touchInset,
			width: 'auto',
			height: 'auto',
			margin: 0,
			borderWidth: 0,
			borderStyle: 'none',
			borderColor: 'transparent',
			borderRadius: 0,
			maskImage: 'none',
			animationName: 'none',
			pointerEvents: 'auto',
		},
	},
})
