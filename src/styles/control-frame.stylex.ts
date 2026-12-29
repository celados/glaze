import * as stylex from '@stylexjs/stylex'

import { fieldMarker } from './field-parts.stylex'
import { danger, success } from './status.stylex'
import { brand, colors, font, motion, shape, size } from './tokens.stylex'

// The control frame (src/primitives/control-frame.tsx, style functions in
// src/stylex/control-frame.ts,
// docs/ui-sdk-migration/components/field.md "Contract for controls in a
// Field"): the Fluid Functionalism field box (registry/default/{input-group,
// input,textarea}.tsx) that every control inside a Field draws. FF's box is a
// real 1px border (`border border-border`, the Input, Textarea and Select
// trigger), never an inset shadow: it takes its pixel, so the text sits 1px
// further in and the heights are FF's with `box-sizing: border-box`. The
// border is `border` at rest, under the hover fill, a neutral foreground/40
// while the control has focus (it wins over the invalid tint), the danger
// color while invalid; half opacity while disabled; the field's success tick
// and the data decorations (icon, trailing icon, suffix, action). `/40` is an
// oklab mix. Only `background-color` and `border-color` fade (FF's 80ms).
//
// Two modes. `self`: a native control (`FieldControl` without decorations) is
// its own box and reads its own pseudo-classes. `box`: the frame `<span>` is
// the box, around the one child marked `data-frame-control` (bare text: a
// decorated `FieldControl`, or a composite's own element such as the Select
// trigger), and reads that control's state through `:has(> ...)`:
// `:focus-visible`, `:disabled` / `[data-disabled]` (UI SDK's state on every
// control), `[data-invalid]` / `[aria-invalid="true"]` and
// `[aria-expanded="true"]` (an open popup control takes no hover fill). Nothing
// here names a component's slot, so any rebuilt control can be the one inside.
const canHover = '@media (hover: hover) and (pointer: fine)'
const forced = '@media (forced-colors: active)'
const tailwindEase = 'cubic-bezier(0.4, 0, 0.2, 1)'
const mix = (color: string, amount: string) =>
	`color-mix(in oklab, ${color} ${amount}, transparent)`
const outerRing = (color: string) => `0 0 0 1px ${color}`
// A focused control's border: neutral foreground at 40%, never an accent.
const focusLine = () => mix(colors.foreground, '40%')
const fadeProps = 'background-color, border-color'
// The box inside its 1px border, top and bottom.
const inner = () => `calc(${size.control} - 2px)`
// A textarea's block padding: its first line sits where an input's text does,
// centered in the box inside the border (FF's 7px, 4px compact).
const textareaPad = () => `calc((${inner()} - ${size.bodyLine}) / 2)`
// A successful field that does not show as invalid shows its tick.
const succeeded = ':is([data-success]):not([data-invalid])'
// Where a glyph sits beside a textarea: on its first line, whose box is the
// control height inside the border (the textarea's block padding centers the
// line in it).
const firstLine = (height: string) => `calc((${inner()} - ${height}) / 2)`

/** The frame `<span>`: its glyphs read its hover. */
export const frameMarker = stylex.defineMarker()

export const controlFrameStyles = stylex.create({
	// No box of its own: the control inside draws it (`self`).
	contents: { display: 'contents' },
	// A native control that is its own box.
	self: {
		boxSizing: 'border-box',
		display: 'block',
		width: '100%',
		minWidth: 0,
		height: { default: size.control, ':is(textarea)': 'auto' },
		margin: 0,
		paddingBlock: {
			default: 0,
			':is(textarea)': textareaPad(),
		},
		paddingInline: size.px,
		borderWidth: 1,
		borderStyle: 'solid',
		// The border never moves at rest. Focus darkens it to a neutral 40% and
		// wins over the invalid tint while the value is fixed; disabled keeps it.
		borderColor: {
			default: colors.border,
			':is([data-invalid], [aria-invalid="true"]):not(:focus)': danger.border,
			':focus': focusLine(),
		},
		borderRadius: { default: shape.input, ':is(textarea)': shape.merged },
		color: colors.foreground,
		colorScheme: colors.scheme,
		fontFamily: font.sans,
		// 16px under a coarse pointer keeps iOS from zooming on focus.
		fontSize: { default: size.text, '@media (pointer: coarse)': '16px' },
		fontWeight: 'inherit',
		lineHeight: size.bodyLine,
		letterSpacing: 'inherit',
		fontVariationSettings: font.normal,
		cursor: {
			default: 'text',
			':is(select)': 'pointer',
			':disabled': 'default',
		},
		// A disabled control takes no fill: hover reads only an enabled one.
		backgroundColor: {
			default: 'transparent',
			':enabled:hover': { default: null, [canHover]: colors.hover },
			':focus': 'transparent',
			':focus:hover': { default: null, [canHover]: 'transparent' },
		},
		opacity: { default: 1, ':disabled': 0.5 },
		// A textarea grows with its content from three lines to ten, then
		// scrolls; without `field-sizing` it keeps three lines and scrolls.
		fieldSizing: { default: null, ':is(textarea)': 'content' },
		minHeight: {
			default: null,
			':is(textarea)': `calc(${size.bodyLine} * 3 + (${size.control} - ${size.bodyLine}))`,
		},
		maxHeight: {
			default: null,
			':is(textarea)': `calc(${size.bodyLine} * 10 + (${size.control} - ${size.bodyLine}))`,
		},
		resize: { default: null, ':is(textarea)': 'none' },
		// oxlint-disable-next-line glaze-repo/native-scroll -- editing surface: FF's textarea stays a native scroller (registry/default/textarea.tsx)
		overflow: { default: null, ':is(textarea)': 'auto' },
		scrollbarWidth: { default: null, ':is(textarea)': 'thin' },
		transitionProperty: fadeProps,
		transitionDuration: motion.colorFade,
		transitionTimingFunction: tailwindEase,
		'::placeholder': { color: colors.mutedForeground },
		// Under forced colors the border keeps the edge in the system color;
		// focus, which no longer recolors it, is a 2px system highlight.
		outline: {
			default: 'none',
			[forced]: { default: null, ':focus': '2px solid Highlight' },
		},
		outlineOffset: { default: null, [forced]: -1 },
	},
	// Borderless look on a native control (`variant: 'borderless'`): transparent
	// border at rest; hairline on hover, focus and invalid colors as `self`.
	selfBorderless: {
		borderColor: {
			default: 'transparent',
			':enabled:hover': {
				default: null,
				[canHover]: colors.border,
			},
			':is([data-invalid], [aria-invalid="true"]):not(:focus)': danger.border,
			':focus': focusLine(),
		},
	},
	// Editorial underline look on a native control (`variant: 'underline'`):
	// bottom 1px rule only, no box border, no radius, flush inline padding, and
	// focus darkens the rule to foreground ink (forced colors keeps the Highlight
	// outline from `self`).
	selfUnderline: {
		borderWidth: 0,
		borderBottomWidth: 1,
		borderRadius: 0,
		paddingInline: 0,
		borderColor: {
			default: colors.border,
			':is([data-invalid], [aria-invalid="true"]):not(:focus)': danger.border,
			':focus': colors.foreground,
			[canHover]: {
				default: colors.border,
				':enabled:not(:focus, [data-invalid], [aria-invalid="true"]):hover':
					colors.borderStrong,
				':is([data-invalid], [aria-invalid="true"]):not(:focus)': danger.border,
				':focus': colors.foreground,
			},
		},
		backgroundColor: {
			default: 'transparent',
			':enabled:hover': { default: null, [canHover]: 'transparent' },
			':focus': 'transparent',
			':focus:hover': { default: null, [canHover]: 'transparent' },
		},
	},
	// The frame is the box, around the control and its decorations: FF's
	// InputField row (12px inset, 8px gaps). A textarea inside keeps its own
	// height (three to ten lines), and the glyphs sit on its first line.
	box: {
		boxSizing: 'border-box',
		display: 'flex',
		alignItems: {
			default: 'center',
			':has(> [data-frame-control]:is(textarea))': 'flex-start',
		},
		gap: size.gap,
		width: '100%',
		minWidth: 0,
		height: {
			default: size.control,
			':has(> [data-frame-control]:is(textarea))': 'auto',
		},
		paddingInline: size.px,
		borderWidth: 1,
		borderStyle: 'solid',
		borderColor: {
			default: colors.border,
			':has(> [data-frame-control]:is([data-invalid], [aria-invalid="true"]):not(:focus-visible, :disabled, [data-disabled]))':
				danger.border,
			':has(> [data-frame-control]:focus-visible)': focusLine(),
		},
		borderRadius: {
			default: shape.input,
			':has(> [data-frame-control]:is(textarea))': shape.merged,
		},
		cursor: 'text',
		// Hover fills the box while the control can take it: not while it has
		// focus, is disabled, or has its popup open.
		backgroundColor: {
			default: 'transparent',
			':hover': {
				default: null,
				[canHover]: {
					default: colors.hover,
					':has(> [data-frame-control]:is(:focus-visible, :disabled, [data-disabled], [aria-expanded="true"]))':
						'transparent',
				},
			},
			// A drag that changes the value through the box (a number input's
			// scrub, UI SDK's `data-scrubbing` on the control) presses it.
			':has(> [data-frame-control][data-scrubbing])': colors.active,
		},
		opacity: {
			default: 1,
			':has(> [data-frame-control]:is(:disabled, [data-disabled]))': 0.5,
		},
		transitionProperty: fadeProps,
		transitionDuration: motion.colorFade,
		transitionTimingFunction: tailwindEase,
		// Under forced colors the border keeps the edge in the system color;
		// the control's focus is a 2px system highlight.
		outline: {
			default: 'none',
			[forced]: {
				default: null,
				':has(> [data-frame-control]:focus-visible)': '2px solid Highlight',
			},
		},
		outlineOffset: { default: null, [forced]: -1 },
	},
	// Borderless look on the frame (`variant: 'borderless'`): no resting border;
	// hairline under the pointer, focus and invalid colors as `box`.
	boxBorderless: {
		borderColor: {
			default: 'transparent',
			':hover': {
				default: null,
				[canHover]: {
					default: colors.border,
					':has(> [data-frame-control]:is([data-invalid], [aria-invalid="true"]):not(:focus-visible, :disabled, [data-disabled]))':
						danger.border,
					':has(> [data-frame-control]:focus-visible)': focusLine(),
					':has(> [data-frame-control]:is(:disabled, [data-disabled]))':
						'transparent',
				},
			},
			':has(> [data-frame-control]:is([data-invalid], [aria-invalid="true"]):not(:focus-visible, :disabled, [data-disabled]))':
				danger.border,
			':has(> [data-frame-control]:focus-visible)': focusLine(),
		},
	},
	// Editorial underline look on the frame (`variant: 'underline'`):
	// bottom 1px rule only, no box fill on hover, darkened to foreground ink on
	// `:focus-within` (or while an expanded popup control is open).
	boxUnderline: {
		borderWidth: 0,
		borderBottomWidth: 1,
		borderRadius: 0,
		paddingInline: 0,
		borderColor: {
			default: colors.border,
			':has(> [data-frame-control]:is([data-invalid], [aria-invalid="true"]):not(:focus, :focus-visible, :disabled, [data-disabled]))':
				danger.border,
			':focus-within': colors.foreground,
			':has(> [data-frame-control][aria-expanded="true"])': colors.foreground,
			[canHover]: {
				default: colors.border,
				':not(:focus-within):not(:has(> [data-frame-control]:is(:disabled, [data-disabled], [data-invalid], [aria-invalid="true"], [aria-expanded="true"]))):hover':
					colors.borderStrong,
				':has(> [data-frame-control]:is([data-invalid], [aria-invalid="true"]):not(:focus, :focus-visible, :disabled, [data-disabled]))':
					danger.border,
				':focus-within': colors.foreground,
				':has(> [data-frame-control][aria-expanded="true"])': colors.foreground,
			},
		},
		backgroundColor: {
			default: 'transparent',
			':hover': {
				default: null,
				[canHover]: {
					default: 'transparent',
					':has(> [data-frame-control]:is(:focus-visible, :disabled, [data-disabled], [aria-expanded="true"]))':
						'transparent',
				},
			},
			':has(> [data-frame-control][data-scrubbing])': colors.active,
		},
		outline: {
			default: 'none',
			[forced]: {
				default: null,
				':focus-within': '2px solid Highlight',
			},
		},
	},
	// A composite whose own element fills the box (the Select trigger): no
	// inset of the frame's, the element carries it and takes every press.
	flush: { paddingInline: 0 },
	// The box is itself the control: a group of inputs (a date input's
	// segments, UI SDK's root) with no one input to read. It reads its own
	// `[data-invalid]` / `[data-disabled]` and an input inside with
	// `:focus-visible`, after `box`.
	group: {
		backgroundColor: {
			default: 'transparent',
			':hover': {
				default: null,
				[canHover]: {
					default: colors.hover,
					':is(:has(:focus-visible), [data-disabled])': 'transparent',
				},
			},
		},
		borderColor: {
			default: colors.border,
			':is([data-invalid], [aria-invalid="true"]):not(:has(:focus-visible), [data-disabled])':
				danger.border,
			':has(:focus-visible)': focusLine(),
		},
		opacity: { default: 1, ':is([data-disabled])': 0.5 },
		outline: {
			default: 'none',
			[forced]: {
				default: null,
				':has(:focus-visible)': '2px solid Highlight',
			},
		},
	},
	// Borderless look on a group control (`DateInput`, `TimeInput`).
	groupBorderless: {
		borderColor: {
			default: 'transparent',
			':hover': {
				default: null,
				[canHover]: {
					default: colors.border,
					':is([data-invalid], [aria-invalid="true"]):not(:has(:focus-visible), [data-disabled])':
						danger.border,
					':has(:focus-visible)': focusLine(),
					':is([data-disabled])': 'transparent',
				},
			},
			':is([data-invalid], [aria-invalid="true"]):not(:has(:focus-visible), [data-disabled])':
				danger.border,
			':has(:focus-visible)': focusLine(),
		},
	},
	// Editorial underline look on a group control (`DateInput`, `TimeInput`):
	// bottom 1px rule only, flush inline padding, darkened on `:focus-within`.
	groupUnderline: {
		borderWidth: 0,
		borderBottomWidth: 1,
		borderRadius: 0,
		paddingInline: 0,
		borderColor: {
			default: colors.border,
			':is([data-invalid], [aria-invalid="true"]):not(:focus-within, [data-disabled])':
				danger.border,
			':focus-within': colors.foreground,
			[canHover]: {
				default: colors.border,
				':not(:focus-within, [data-disabled], [data-invalid], [aria-invalid="true"]):hover':
					colors.borderStrong,
				':is([data-invalid], [aria-invalid="true"]):not(:focus-within, [data-disabled])':
					danger.border,
				':focus-within': colors.foreground,
			},
		},
		backgroundColor: {
			default: 'transparent',
			':hover': {
				default: null,
				[canHover]: {
					default: 'transparent',
					':is(:has(:focus-visible), [data-disabled])': 'transparent',
				},
			},
		},
		outline: {
			default: 'none',
			[forced]: {
				default: null,
				':focus-within': '2px solid Highlight',
			},
		},
	},
	// A native control inside the box: bare text, the box draws the rest.
	bare: {
		boxSizing: 'border-box',
		flexGrow: 1,
		display: 'block',
		width: '100%',
		minWidth: 0,
		height: { default: '100%', ':is(textarea)': 'auto' },
		margin: 0,
		paddingBlock: {
			default: 0,
			':is(textarea)': textareaPad(),
		},
		paddingInline: 0,
		borderWidth: 0,
		borderRadius: 0,
		backgroundColor: 'transparent',
		// oxlint-disable-next-line glaze-stylex/focus-outline -- the frame draws the focus border (`box`, the control's `:focus-visible`)
		outline: 'none',
		color: colors.foreground,
		colorScheme: colors.scheme,
		fontFamily: font.sans,
		fontSize: { default: size.text, '@media (pointer: coarse)': '16px' },
		fontWeight: 'inherit',
		lineHeight: size.bodyLine,
		letterSpacing: 'inherit',
		fontVariationSettings: font.normal,
		cursor: {
			default: 'text',
			':is(select)': 'pointer',
			':disabled': 'default',
		},
		// The textarea contract, as in `self`, inside the box's border.
		fieldSizing: { default: null, ':is(textarea)': 'content' },
		minHeight: {
			default: null,
			':is(textarea)': `calc(${size.bodyLine} * 3 + (${inner()} - ${size.bodyLine}))`,
		},
		maxHeight: {
			default: null,
			':is(textarea)': `calc(${size.bodyLine} * 10 + (${inner()} - ${size.bodyLine}))`,
		},
		resize: { default: null, ':is(textarea)': 'none' },
		// oxlint-disable-next-line glaze-repo/native-scroll -- editing surface: FF's textarea stays a native scroller (registry/default/textarea.tsx)
		overflow: { default: null, ':is(textarea)': 'auto' },
		scrollbarWidth: { default: null, ':is(textarea)': 'thin' },
		'::placeholder': { color: colors.mutedForeground },
	},
	// A glyph that wakes with the control: muted at rest, the text color and a
	// heavier stroke while the box is hovered or the control has focus.
	icon: {
		flexShrink: 0,
		display: 'block',
		width: size.icon,
		height: size.icon,
		marginBlockStart: {
			default: null,
			[stylex.when.ancestor(
				':has(> textarea[data-frame-control])',
				frameMarker,
			)]: firstLine(size.icon),
		},
		pointerEvents: 'none',
		strokeWidth: {
			default: 1.5,
			[stylex.when.ancestor(
				':has(> [data-frame-control]:focus-visible)',
				frameMarker,
			)]: 2,
			[stylex.when.ancestor(':hover', frameMarker)]: {
				default: null,
				[canHover]: 2,
			},
		},
		color: {
			default: colors.mutedForeground,
			[stylex.when.ancestor(
				':has(> [data-frame-control]:focus-visible)',
				frameMarker,
			)]: colors.foreground,
			[stylex.when.ancestor(':hover', frameMarker)]: {
				default: null,
				[canHover]: colors.foreground,
			},
		},
		transitionProperty: 'color, stroke-width',
		transitionDuration: motion.colorFade,
		transitionTimingFunction: tailwindEase,
	},
	// The trailing glyph hides while the success tick stands in its place.
	trailingIcon: {
		display: {
			default: 'block',
			[stylex.when.ancestor(succeeded, fieldMarker)]: 'none',
		},
	},
	// A text suffix inside the box (a domain after a workspace slug).
	suffix: {
		flexShrink: 0,
		marginBlockStart: {
			default: null,
			[stylex.when.ancestor(
				':has(> textarea[data-frame-control])',
				frameMarker,
			)]: firstLine(size.bodyLine),
		},
		color: colors.mutedForeground,
		fontSize: size.text,
		lineHeight: size.bodyLine,
		fontVariationSettings: font.normal,
		whiteSpace: 'nowrap',
		cursor: 'default',
	},
	// An action inside the box: FF's combobox field buttons (clear/chevron) on
	// `size.fieldInner` and `shape.fieldButton`, muted ink that turns foreground
	// on hover, the hover/press fill, the 1px focus ring. The last one sits
	// 4px closer to the edge, as the combobox's chevron. Disabled (its own
	// `disabled`, or the control's), it dims and takes no fill.
	action: {
		display: 'flex',
		flexShrink: 0,
		alignItems: 'center',
		justifyContent: 'center',
		gap: 4,
		minWidth: size.fieldInner,
		height: size.fieldInner,
		margin: 0,
		marginBlockStart: {
			default: null,
			[stylex.when.ancestor(
				':has(> textarea[data-frame-control])',
				frameMarker,
			)]: firstLine(size.fieldInner),
		},
		marginInlineEnd: -4,
		paddingBlock: 0,
		paddingInline: 4,
		borderWidth: 0,
		borderRadius: shape.fieldButton,
		backgroundColor: {
			default: 'transparent',
			':not(:disabled, [aria-disabled="true"]):hover': {
				default: null,
				[canHover]: colors.hover,
			},
			':not(:disabled, [aria-disabled="true"]):active': {
				default: colors.active,
				[canHover]: colors.active,
			},
		},
		color: {
			default: colors.mutedForeground,
			':not(:disabled, [aria-disabled="true"]):hover': {
				default: null,
				[canHover]: colors.foreground,
			},
		},
		fontFamily: 'inherit',
		fontSize: size.caption,
		lineHeight: size.captionLine,
		textDecoration: 'none',
		outline: 'none',
		cursor: {
			default: 'pointer',
			':is(:disabled, [aria-disabled="true"])': 'default',
		},
		opacity: { default: 1, ':is(:disabled, [aria-disabled="true"])': 0.5 },
		boxShadow: {
			default: null,
			':focus-visible': outerRing(brand.focusRing),
		},
		transitionProperty: 'color, background-color, opacity',
		transitionDuration: motion.colorFade,
		transitionTimingFunction: tailwindEase,
	},
	actionIcon: { display: 'block', width: size.icon, height: size.icon },
	// The field's success tick: FF input-copy's check in the success color,
	// drawn (`pathLength` 0 → 1 over 80ms, ease out) when it appears. A
	// composite places it beside its own trailing glyph (the Select chevron).
	tick: {
		flexShrink: 0,
		display: {
			default: 'none',
			[stylex.when.ancestor(succeeded, fieldMarker)]: 'block',
		},
		width: size.icon,
		height: size.icon,
		marginBlockStart: {
			default: null,
			[stylex.when.ancestor(
				':has(> textarea[data-frame-control])',
				frameMarker,
			)]: firstLine(size.icon),
		},
		color: success.text,
		pointerEvents: 'none',
	},
	tickPath: {
		// Gap of 2 keeps the next dash past the endpoint so macOS WKWebView
		// does not paint a round-cap dot at offset 1 (#442).
		strokeDasharray: '1 2',
		strokeDashoffset: {
			default: 0,
			'@starting-style': {
				default: 1,
				'@media (prefers-reduced-motion: reduce)': 0,
			},
		},
		transitionProperty: 'stroke-dashoffset',
		// FF input-copy's 0.08s: the `fast` tier's CSS time.
		transitionDuration: motion.fastDuration,
		transitionTimingFunction: 'ease-out',
	},
})
