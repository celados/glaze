import * as stylex from '@stylexjs/stylex'

import { brand, colors, font, motion, shape, size } from './tokens.stylex'

// Collapsible: Fluid Functionalism's own disclosure, the trigger row and panel
// of ThinkingSteps (registry/radix/thinking-steps.tsx, which mirrors FF's
// accordion trigger), on UI SDK's Collapsible
// (docs/ui-sdk-migration/components/collapsible.md).
//
// Every state is a selector on UI SDK's own attributes (`data-open`,
// `data-disabled`, `data-starting-style`, `data-ending-style`) and on
// `:hover` / `:focus-visible`, and every change is a CSS transition:
// - the panel's height runs between 0 and UI SDK's measured
//   `--collapsible-panel-height` (the `fast` spring in, the `fast` exit tween
//   out), its opacity fading on a shorter time; UI SDK keeps the panel mounted until
//   that exit has finished;
// - the chevron turns 90° on the `fast` spring;
// - the hover fill and the open tints (`highlight`) are pseudo-elements that
//   fade, so the row's own background never fights them.
// Reduced motion keeps the fades and drops the movement (height and turn).
// `stylex.when.*` compiles only inline, inside `stylex.create`, so each use is
// written out.

/** On the trigger: its label and chevron read its hover and open state. */
export const collapsibleTriggerMarker = stylex.defineMarker()

const tailwindEase = 'cubic-bezier(0.4, 0, 0.2, 1)'
// Hover reacts to a mouse, never to a touch (FF reads `pointerType`).
const canHover = '@media (hover: hover) and (pointer: fine)'
const reduced = '@media (prefers-reduced-motion: reduce)'
const forced = '@media (forced-colors: active)'
const open = ':is([data-open])'
const disabled = ':is([data-disabled])'
// The panel's hidden pose: its first frame, and all of its exit.
const hidden = ':is([data-starting-style], [data-ending-style])'
const exiting = ':is([data-ending-style])'
// Not `:dir(rtl)`: Lightning CSS lowers it to a `:lang(...)` list under
// Glaze's targets, which a `dir="rtl"` attribute never matches.
const rtl = ':is([dir="rtl"] *)'

// Token reads stay inside functions called in `stylex.create`, so the vars
// module is not kept in the runtime JS.
const fastExit = () => `calc(${motion.fastExit} * 1s)`
const moderateExit = () => `calc(${motion.moderateExit} * 1s)`
// FF's 120ms tint fade-in (accordion `duration: 0.12`): no token names it, so
// it is a ratio of the moderate tier's time (160ms × 3/4), which tempo and
// `motionTheme()` still scale.
const tintIn = () => `calc(${motion.moderateDuration} * 3 / 4)`

/** A fill layer behind the row or the whole disclosure; it only fades. */
const layer = () =>
	({
		content: '""',
		position: 'absolute',
		inset: 0,
		zIndex: -1,
		borderRadius: shape.bg,
		pointerEvents: 'none',
		opacity: 0,
		transitionProperty: 'opacity',
	}) as const

export const collapsibleStyles = stylex.create({
	/** UI SDK's root `<div>`: a column that hugs its row, the `item` tint behind. */
	root: {
		position: 'relative',
		isolation: 'isolate',
		display: 'flex',
		flexDirection: 'column',
		alignItems: 'flex-start',
		maxWidth: '100%',
		fontFamily: font.sans,
		lineHeight: 1.5,
	},
	/** `highlight="item"`: the row and its panel tinted as one block while open. */
	tintItem: {
		'::before': {
			...layer(),
			backgroundColor: colors.accentTint,
			opacity: { default: 0, [open]: 1 },
			// In on FF's 120ms (`tintIn`), out on the moderate exit tween.
			transitionDuration: { default: moderateExit(), [open]: tintIn() },
			transitionTimingFunction: tailwindEase,
		},
	},
	/** UI SDK's trigger `<button>`: FF's trigger row, as wide as its label. */
	trigger: {
		position: 'relative',
		isolation: 'isolate',
		display: 'flex',
		alignItems: 'center',
		gap: 10,
		width: 'fit-content',
		maxWidth: '100%',
		margin: 0,
		borderWidth: 0,
		borderRadius: shape.item,
		paddingInline: size.px,
		paddingBlock: size.accordionPy,
		backgroundColor: 'transparent',
		color: 'inherit',
		font: 'inherit',
		textAlign: 'start',
		cursor: 'pointer',
		userSelect: 'none',
		// The ring is the box-shadow below, on :focus-visible; in forced colors,
		// where box-shadow is dropped, it is an outline.
		outlineStyle: {
			default: 'none',
			[forced]: { default: 'none', ':focus-visible': 'solid' },
		},
		outlineWidth: { default: null, [forced]: '2px' },
		outlineOffset: { default: null, [forced]: '2px' },
		outlineColor: { default: null, [forced]: 'Highlight' },
		boxShadow: {
			default: 'none',
			':focus-visible': `0 0 0 1px ${brand.focusRing}`,
		},
		// Glaze addition (FF rows cannot be disabled): FF Button's convention.
		// UI SDK keeps a disabled trigger focusable (`aria-disabled`).
		opacity: { default: 1, [disabled]: 0.5 },
		pointerEvents: { default: 'auto', [disabled]: 'none' },
		// The hover fill: in on the color fade, out on the fast exit tween.
		'::after': {
			...layer(),
			backgroundColor: colors.hover,
			opacity: { default: 0, [canHover]: { default: 0, ':hover': 1 } },
			transitionDuration: {
				default: fastExit(),
				[canHover]: { default: fastExit(), ':hover': motion.colorFade },
			},
			transitionTimingFunction: tailwindEase,
		},
	},
	/**
	 * `highlight="trigger"` (the default): the open tint shows under the hover
	 * fill while an open row is hovered.
	 */
	tintTrigger: {
		'::before': {
			...layer(),
			backgroundColor: colors.accentTint,
			opacity: {
				default: 0,
				[canHover]: { default: 0, [`${open}:hover`]: 1 },
			},
			// In on FF's 120ms (`tintIn`), out on the moderate exit tween.
			transitionDuration: {
				default: moderateExit(),
				[canHover]: { default: moderateExit(), [`${open}:hover`]: tintIn() },
			},
			transitionTimingFunction: tailwindEase,
		},
	},
	/** The label: muted, lit while the row is hovered or open. */
	label: {
		minWidth: 0,
		overflow: 'hidden',
		textOverflow: 'ellipsis',
		whiteSpace: 'nowrap',
		fontSize: size.text,
		lineHeight: size.bodyLine,
		color: {
			default: colors.mutedForeground,
			[stylex.when.ancestor(open, collapsibleTriggerMarker)]: colors.foreground,
			[canHover]: {
				default: colors.mutedForeground,
				[stylex.when.ancestor(open, collapsibleTriggerMarker)]:
					colors.foreground,
				[stylex.when.ancestor(':hover', collapsibleTriggerMarker)]:
					colors.foreground,
			},
		},
		transitionProperty: 'color',
		transitionDuration: motion.colorFade,
		transitionTimingFunction: tailwindEase,
	},
	/**
	 * FF's chevron-right: turns 90° (toward the panel) on the `fast` spring when
	 * the panel opens, and back when it closes; lit like the label, with a
	 * heavier stroke. Right to left it points the other way and turns the other
	 * way, still down when open.
	 */
	chevron: {
		display: 'block',
		flexShrink: 0,
		width: size.icon,
		height: size.icon,
		strokeWidth: {
			default: 1.5,
			[stylex.when.ancestor(open, collapsibleTriggerMarker)]: 2,
			[canHover]: {
				default: 1.5,
				[stylex.when.ancestor(open, collapsibleTriggerMarker)]: 2,
				[stylex.when.ancestor(':hover', collapsibleTriggerMarker)]: 2,
			},
		},
		color: {
			default: colors.mutedForeground,
			[stylex.when.ancestor(open, collapsibleTriggerMarker)]: colors.foreground,
			[canHover]: {
				default: colors.mutedForeground,
				[stylex.when.ancestor(open, collapsibleTriggerMarker)]:
					colors.foreground,
				[stylex.when.ancestor(':hover', collapsibleTriggerMarker)]:
					colors.foreground,
			},
		},
		scale: { default: null, [rtl]: '-1 1' },
		rotate: {
			default: '0deg',
			[stylex.when.ancestor(open, collapsibleTriggerMarker)]: {
				default: '90deg',
				[rtl]: '-90deg',
			},
		},
		transitionProperty: {
			default: 'rotate, color, stroke-width',
			[reduced]: 'color, stroke-width',
		},
		transitionDuration: `${motion.fastSpringDuration}, ${motion.colorFade}, ${motion.colorFade}`,
		transitionTimingFunction: `${motion.fastSpringEasing}, ${tailwindEase}, ${tailwindEase}`,
	},
	/**
	 * UI SDK's panel `<div>`: its height runs between 0 and the measured
	 * `--collapsible-panel-height` (`auto` once open), its opacity on a shorter
	 * time. UI SDK holds the hidden pose for the first frame
	 * (`data-starting-style`) and through the exit (`data-ending-style`), and
	 * unmounts after it.
	 */
	panel: {
		alignSelf: 'stretch',
		overflow: 'hidden',
		boxSizing: 'border-box',
		height: {
			default: 'var(--collapsible-panel-height)',
			[hidden]: { default: 0, [reduced]: 'var(--collapsible-panel-height)' },
		},
		opacity: { default: 1, [hidden]: 0 },
		transitionProperty: {
			default: 'height, opacity',
			[reduced]: 'opacity',
		},
		// Opening: height on the fast spring, opacity linear over the fast exit
		// tween's time (FF's 60ms fade, shorter than the spring). Closing: both on
		// the fast exit tween (ease-out).
		transitionDuration: {
			default: `${motion.fastSpringDuration}, ${fastExit()}`,
			[exiting]: `${fastExit()}, ${fastExit()}`,
			[reduced]: fastExit(),
		},
		transitionTimingFunction: {
			default: `${motion.fastSpringEasing}, linear`,
			[exiting]: 'ease-out',
			[reduced]: 'linear',
		},
	},
	/** The padded box inside the panel, so the padding leaves with the height. */
	inner: {
		paddingTop: 4,
		paddingInline: size.px,
		paddingBottom: size.accordionPb,
		color: colors.mutedForeground,
		fontSize: size.text,
		lineHeight: size.bodyLine,
	},
	/** `flush`: removes horizontal padding from the trigger and panel body. */
	flush: { paddingInline: 0 },
})

/**
 * On a ThinkingSteps disclosure trigger (src/components/thinking-steps.tsx):
 * its label and chevron read its hover and open state.
 */
export const thinkingTriggerMarker = stylex.defineMarker()

/**
 * ThinkingSteps' disclosure (its header row and nested details) on UI SDK's
 * Collapsible parts, composed directly: FF's accordion trigger row (a label
 * cell with a dual-weight label and the chevron inside it), and a panel whose
 * height runs on the `moderate` spring both ways with no fade (FF
 * CollapsePanel, bounce 0). The rest of ThinkingSteps' look is
 * src/styles/thinking-steps.stylex.ts.
 */
export const thinkingDisclosureStyles = stylex.create({
	/**
	 * UI SDK's trigger `<button>`: FF's accordion trigger row, as wide as its
	 * label (`w-fit`), the hover fill behind it.
	 */
	trigger: {
		position: 'relative',
		zIndex: 10,
		isolation: 'isolate',
		display: 'flex',
		alignItems: 'center',
		gap: 10,
		width: 'fit-content',
		maxWidth: '100%',
		margin: 0,
		borderWidth: 0,
		borderRadius: shape.item,
		paddingInline: size.px,
		paddingBlock: size.accordionPy,
		backgroundColor: 'transparent',
		color: 'inherit',
		font: 'inherit',
		textAlign: 'start',
		cursor: 'pointer',
		userSelect: 'none',
		// The ring is the box-shadow below, on :focus-visible; in forced colors,
		// where box-shadow is dropped, it is an outline.
		outlineStyle: {
			default: 'none',
			[forced]: { default: 'none', ':focus-visible': 'solid' },
		},
		outlineWidth: { default: null, [forced]: '2px' },
		outlineOffset: { default: null, [forced]: '2px' },
		outlineColor: { default: null, [forced]: 'Highlight' },
		boxShadow: {
			default: 'none',
			':focus-visible': `0 0 0 1px ${brand.focusRing}`,
		},
		// Glaze addition (FF rows cannot be disabled): FF Button's convention.
		// UI SDK keeps a disabled trigger focusable (`aria-disabled`).
		opacity: { default: 1, [disabled]: 0.5 },
		pointerEvents: { default: 'auto', [disabled]: 'none' },
		// The hover fill: in on the color fade, out on the fast exit tween.
		'::after': {
			content: '""',
			position: 'absolute',
			inset: 0,
			zIndex: -1,
			borderRadius: shape.bg,
			pointerEvents: 'none',
			backgroundColor: colors.hover,
			opacity: { default: 0, [canHover]: { default: 0, ':hover': 1 } },
			transitionProperty: 'opacity',
			transitionDuration: {
				default: fastExit(),
				[canHover]: { default: fastExit(), ':hover': motion.colorFade },
			},
			transitionTimingFunction: tailwindEase,
		},
	},
	/**
	 * The label cell: muted, lit while the row is hovered or open; the chevron
	 * sits in it, 8px after the label plus its own margin.
	 */
	labelCell: {
		display: 'flex',
		alignItems: 'center',
		gap: 8,
		flexGrow: 0,
		flexShrink: 1,
		flexBasis: 'auto',
		minWidth: 0,
		whiteSpace: 'nowrap',
		textAlign: 'left',
		fontSize: size.text,
		lineHeight: size.bodyLine,
		color: {
			default: colors.mutedForeground,
			[stylex.when.ancestor(open, thinkingTriggerMarker)]: colors.foreground,
			[canHover]: {
				default: colors.mutedForeground,
				[stylex.when.ancestor(open, thinkingTriggerMarker)]: colors.foreground,
				[stylex.when.ancestor(':hover', thinkingTriggerMarker)]:
					colors.foreground,
			},
		},
		transitionProperty: 'color',
		transitionDuration: motion.colorFade,
		transitionTimingFunction: tailwindEase,
	},
	labelText: {
		fontVariationSettings: {
			default: font.normal,
			[stylex.when.ancestor(open, thinkingTriggerMarker)]: font.semibold,
		},
		transitionProperty: 'font-variation-settings',
		transitionDuration: motion.colorFade,
		transitionTimingFunction: tailwindEase,
	},
	/**
	 * FF's chevron-right: turns 90° (toward the panel) on the `fast` spring when
	 * the panel opens, and back when it closes; lit like the label, with a
	 * heavier stroke.
	 */
	chevron: {
		display: 'block',
		flexShrink: 0,
		width: size.icon,
		height: size.icon,
		strokeWidth: {
			default: 1.5,
			[stylex.when.ancestor(open, thinkingTriggerMarker)]: 2,
			[canHover]: {
				default: 1.5,
				[stylex.when.ancestor(open, thinkingTriggerMarker)]: 2,
				[stylex.when.ancestor(':hover', thinkingTriggerMarker)]: 2,
			},
		},
		color: {
			default: colors.mutedForeground,
			[stylex.when.ancestor(open, thinkingTriggerMarker)]: colors.foreground,
			[canHover]: {
				default: colors.mutedForeground,
				[stylex.when.ancestor(open, thinkingTriggerMarker)]: colors.foreground,
				[stylex.when.ancestor(':hover', thinkingTriggerMarker)]:
					colors.foreground,
			},
		},
		rotate: {
			default: '0deg',
			[stylex.when.ancestor(open, thinkingTriggerMarker)]: '90deg',
		},
		transitionProperty: {
			default: 'rotate, color, stroke-width',
			[reduced]: 'color, stroke-width',
		},
		transitionDuration: `${motion.fastSpringDuration}, ${motion.colorFade}, ${motion.colorFade}`,
		transitionTimingFunction: `${motion.fastSpringEasing}, ${tailwindEase}, ${tailwindEase}`,
	},
	/**
	 * UI SDK's panel `<div>` (kept mounted, `hidden` once closed): its height
	 * runs between 0 and the measured `--collapsible-panel-height` (`auto` once
	 * open) on the `moderate` spring, both ways (FF CollapsePanel: bounce 0, no
	 * fade).
	 */
	panel: {
		overflow: 'hidden',
		alignSelf: 'stretch',
		height: {
			default: 'var(--collapsible-panel-height)',
			[hidden]: { default: 0, [reduced]: 'var(--collapsible-panel-height)' },
		},
		transitionProperty: { default: 'height', [reduced]: 'none' },
		transitionDuration: motion.moderateSpringDuration,
		transitionTimingFunction: motion.moderateSpringEasing,
	},
})
