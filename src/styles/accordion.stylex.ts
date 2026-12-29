import * as stylex from '@stylexjs/stylex'

import { brand, colors, font, motion, shape, size } from './tokens.stylex'

// Fluid Functionalism Accordion (registry/radix/accordion.tsx) on UI SDK's
// Accordion (docs/ui-sdk-migration/dom-contract.md#accordion).
//
// Every state is a selector on UI SDK's attributes (`data-open`,
// `data-disabled`, `data-starting-style`, `data-ending-style`) and
// pseudo-classes, and every change is a CSS transition:
// - the panel's height runs between 0 and UI SDK's measured
//   `--accordion-panel-height`: the `fast` spring opening, the `fast` exit
//   tween closing, the text fading ahead of the clip edge; UI SDK keeps the
//   panel mounted until the exit has finished;
// - the chevron turns 90° on the `fast` spring;
// - the hover fill is each trigger's own `::after`, fading in on the color
//   fade and out on the `fast` exit (FF's group hover travels between rows;
//   that travelling highlight is the deferred list-highlight module);
// - `highlight="item"` tints the open item (row and panel) with its own
//   `::before`, which follows the item's box while the panel animates;
//   `highlight="trigger"` tints the open row while it is hovered;
// - the keyboard focus ring is each trigger's own outline on `:focus-visible`.
// Preflight's button and heading resets, `font-family` and
// `svg { display: block }` are stated here because Glaze consumers do not
// load it. `stylex.when.*` compiles only inline, inside `stylex.create`, so
// each condition is a plain string.

const tailwindEase = 'cubic-bezier(0.4, 0, 0.2, 1)'
// Hover reacts to a mouse, never to a touch.
const canHover = '@media (hover: hover) and (pointer: fine)'
const reduced = '@media (prefers-reduced-motion: reduce)'
// Forced colors drop backgrounds and box-shadow: the ring is an outline in the
// system highlight, a disabled row reads as GrayText.
const forced = '@media (forced-colors: active)'
// Not `:dir(rtl)`: Lightning CSS lowers it to a `:lang(...)` list under
// Glaze's targets, which a `dir="rtl"` attribute never matches.
const rtl = ':is([dir="rtl"] *)'
// A trigger's states, read by the parts inside it (literals: the hover lint
// reads them).
const inOpen = ':is([data-slot="accordion-trigger"][data-open] *)'
const inHovered =
	':is([data-slot="accordion-trigger"]:not([data-disabled]):hover *)'
const inFocused = ':is([data-slot="accordion-trigger"]:focus-visible *)'
const inDisabled = ':is([data-slot="accordion-trigger"][data-disabled] *)'
// The panel's closed pose: its first frame opening, and the whole exit.
const collapsed = ':is([data-starting-style], [data-ending-style])'
const exiting = ':is([data-ending-style])'

// FF's chevron is a `motion.span` without `initial`: an item that renders open
// turns its chevron once, from rest, as it mounts. Every glyph plays this
// animation once when it is inserted, from the rest pose relative to its box
// (`--accordion-glyph-rest`: none for a closed item, a quarter turn back for
// an open one, whose box already stands at the open angle). The name never
// changes with the state, so a toggle (the box's own transition), a
// re-render or hydration never replays it.
const turnIn = stylex.keyframes({
	from: { rotate: 'var(--accordion-glyph-rest)' },
})

export const accordionPartStyles = stylex.create({
	/** UI SDK's root: a column of items that fills its container. */
	root: {
		display: 'flex',
		flexDirection: 'column',
		gap: 2,
		width: '100%',
		fontFamily: font.sans,
		lineHeight: 1.5,
		color: colors.foreground,
	},
	/** An item: the positioned box its open tint fills. */
	item: {
		position: 'relative',
		isolation: 'isolate',
	},
	/**
	 * `highlight="item"`: the open item's tint, row and panel as one block. It
	 * fades in on the `moderate` exit time and out on the same tween, and follows
	 * the item's height while the panel animates.
	 */
	itemTint: {
		'::before': {
			content: '""',
			position: 'absolute',
			zIndex: -1,
			inset: 0,
			borderRadius: shape.bg,
			pointerEvents: 'none',
			backgroundColor: colors.accentTint,
			opacity: { default: 0, ':is([data-open])': 1 },
			transitionProperty: 'opacity',
			transitionDuration: `calc(${motion.moderateExit} * 1s)`,
			transitionTimingFunction: {
				default: 'ease-out',
				':is([data-open])': tailwindEase,
			},
		},
	},
	/** UI SDK's heading around the trigger: no heading look of its own. */
	header: {
		margin: 0,
		font: 'inherit',
	},
	/**
	 * The trigger row: the label and the chevron, a hover fill (`::after`) over
	 * the row tint (`::before`, `highlight="trigger"` only).
	 */
	trigger: {
		position: 'relative',
		isolation: 'isolate',
		display: 'flex',
		alignItems: 'center',
		gap: size.gap,
		width: '100%',
		boxSizing: 'border-box',
		margin: 0,
		borderWidth: 0,
		borderRadius: shape.item,
		paddingInline: size.px,
		paddingBlock: size.accordionPy,
		backgroundColor: 'transparent',
		font: 'inherit',
		color: 'inherit',
		textAlign: 'start',
		cursor: 'pointer',
		userSelect: 'none',
		outlineStyle: 'solid',
		outlineWidth: { default: 0, ':focus-visible': 1 },
		outlineColor: { default: brand.focusRing, [forced]: 'Highlight' },
		outlineOffset: 0,
		// Glaze addition (FF rows cannot be disabled): FF Button's convention.
		// UI SDK keeps a disabled trigger focusable.
		opacity: { default: null, ':is([data-disabled])': 0.5 },
		pointerEvents: { default: null, ':is([data-disabled])': 'none' },
		'::after': {
			content: '""',
			position: 'absolute',
			zIndex: -1,
			inset: 0,
			borderRadius: shape.bg,
			pointerEvents: 'none',
			backgroundColor: colors.hover,
			opacity: {
				default: 0,
				[canHover]: { default: 0, ':is(:hover:not([data-disabled]))': 1 },
			},
			transitionProperty: 'opacity',
			transitionDuration: {
				default: `calc(${motion.fastExit} * 1s)`,
				[canHover]: {
					default: `calc(${motion.fastExit} * 1s)`,
					':is(:hover:not([data-disabled]))': motion.colorFade,
				},
			},
			transitionTimingFunction: tailwindEase,
		},
	},
	/** `highlight="trigger"`: the open row tints while it is hovered. */
	triggerTint: {
		'::before': {
			content: '""',
			position: 'absolute',
			zIndex: -1,
			inset: 0,
			borderRadius: shape.bg,
			pointerEvents: 'none',
			backgroundColor: colors.accentTint,
			opacity: {
				default: 0,
				[canHover]: { default: 0, ':is([data-open]:hover)': 1 },
			},
			transitionProperty: 'opacity',
			transitionDuration: `calc(${motion.moderateExit} * 1s)`,
			transitionTimingFunction: 'ease-out',
		},
	},
	/**
	 * The label: an invisible semibold copy reserves the bold width, so the row
	 * does not reflow when its item opens.
	 */
	labelCell: {
		display: 'inline-grid',
		flexGrow: 1,
		flexShrink: 1,
		flexBasis: '0%',
		textAlign: 'start',
		fontSize: size.text,
		lineHeight: size.bodyLine,
	},
	stack: { gridColumnStart: 1, gridRowStart: 1 },
	ghost: { visibility: 'hidden', fontVariationSettings: font.semibold },
	/** Muted; foreground when lit (open, hovered, focused); semibold when open. */
	label: {
		color: {
			default: colors.mutedForeground,
			[inOpen]: colors.foreground,
			[inFocused]: colors.foreground,
			[canHover]: {
				default: colors.mutedForeground,
				[inOpen]: colors.foreground,
				[inFocused]: colors.foreground,
				[inHovered]: colors.foreground,
			},
			[forced]: { default: 'CanvasText', [inDisabled]: 'GrayText' },
		},
		fontVariationSettings: { default: font.normal, [inOpen]: font.semibold },
		transitionProperty: 'color, font-variation-settings',
		transitionDuration: motion.colorFade,
		transitionTimingFunction: tailwindEase,
	},
	/** The chevron's box: turns 90° (toward the panel) on the `fast` spring. */
	chevron: {
		display: 'inline-flex',
		flexShrink: 0,
		alignItems: 'center',
		justifyContent: 'center',
		// A right chevron points to the line's end: mirrored right to left.
		rotate: {
			default: '0deg',
			[inOpen]: '90deg',
			[rtl]: { default: '180deg', [inOpen]: '90deg' },
		},
		transitionProperty: { default: 'rotate', [reduced]: 'none' },
		transitionDuration: motion.fastSpringDuration,
		transitionTimingFunction: motion.fastSpringEasing,
	},
	/**
	 * The glyph: muted, foreground and stroke 2 when lit. An item that renders
	 * open turns it once at mount (FF), on the `fast` spring; a turn the glyph
	 * starts with, so a toggle, a re-render or hydration never replays it.
	 */
	glyph: {
		display: 'block',
		width: size.icon,
		height: size.icon,
		'--accordion-glyph-rest': {
			default: '0deg',
			[inOpen]: '-90deg',
			[rtl]: { default: '0deg', [inOpen]: '90deg' },
		},
		animationName: { default: turnIn, [reduced]: 'none' },
		animationDuration: motion.fastSpringDuration,
		animationTimingFunction: motion.fastSpringEasing,
		strokeWidth: {
			default: 1.5,
			[inOpen]: 2,
			[inFocused]: 2,
			[canHover]: {
				default: 1.5,
				[inOpen]: 2,
				[inFocused]: 2,
				[inHovered]: 2,
			},
		},
		color: {
			default: colors.mutedForeground,
			[inOpen]: colors.foreground,
			[inFocused]: colors.foreground,
			[canHover]: {
				default: colors.mutedForeground,
				[inOpen]: colors.foreground,
				[inFocused]: colors.foreground,
				[inHovered]: colors.foreground,
			},
			[forced]: { default: 'CanvasText', [inDisabled]: 'GrayText' },
		},
		transitionProperty: 'color, stroke-width',
		transitionDuration: motion.colorFade,
		transitionTimingFunction: tailwindEase,
	},
	/**
	 * UI SDK's panel: its height runs between 0 and the measured
	 * `--accordion-panel-height` (`auto` once open), the `fast` spring opening
	 * and the `fast` exit closing; the text fades ahead of the clip edge. Under
	 * reduced motion the height lands at once and only the fade stays.
	 */
	panel: {
		overflow: 'hidden',
		height: { default: 'var(--accordion-panel-height)', [collapsed]: 0 },
		opacity: { default: 1, [collapsed]: 0 },
		transitionProperty: { default: 'height, opacity', [reduced]: 'opacity' },
		// The fade: the `fast` exit time opening (FF: 60ms), two thirds of it
		// closing (FF: 40ms), so it runs ahead of the clip edge either way.
		transitionDuration: {
			default: `${motion.fastSpringDuration}, calc(${motion.fastExit} * 1s)`,
			[exiting]: `calc(${motion.fastExit} * 1s), calc(${motion.fastExit} * 2s / 3)`,
			[reduced]: {
				default: `calc(${motion.fastExit} * 1s)`,
				[exiting]: `calc(${motion.fastExit} * 2s / 3)`,
			},
		},
		transitionTimingFunction: {
			default: `${motion.fastSpringEasing}, ${tailwindEase}`,
			[exiting]: 'ease-out',
		},
	},
	/** The panel's content box: the padding stays out of the measured clip. */
	inner: {
		paddingTop: 4,
		paddingInline: size.px,
		paddingBottom: size.accordionPb,
		color: colors.mutedForeground,
		fontSize: size.text,
		lineHeight: size.bodyLine,
	},
})
