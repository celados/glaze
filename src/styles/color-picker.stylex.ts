import * as stylex from '@stylexjs/stylex'

import { brand, colors, font, motion, shape, size } from './tokens.stylex'

// Color Picker on UI SDK's ColorPicker
// (docs/ui-sdk-migration/dom-contract.md#color-picker), drawn after Fluid
// Functionalism's panel (registry/default/color-picker.tsx at the pin): one
// compact card holding the saturation and brightness square, the hue rail and
// the alpha rail over a checkerboard, a row with the format menu and the
// eyedropper, a row with the value field and the alpha percent, and FF's
// swatch strip. The thumbs are rounded squares in the live color, a white
// border and a soft shadow keeping them visible on light and dark alike.
//
// UI SDK writes the colors as variables (`--color-picker-color`,
// `--color-area-background`, `--color-slider-background`) and the thumbs'
// places inline (`position: absolute` and a percent); Glaze sizes the parts,
// paints those variables and centers each thumb on its point. Nothing clips:
// the square and the rails round their own backgrounds, so a thumb's focus
// ring shows whole at an edge. States are UI SDK's: `data-disabled`,
// `data-readonly`, `data-channel`, `data-selected`, `data-unsupported`, and
// the popover trigger's `aria-expanded`.
//
// Feel: a thumb never lags the pointer (UI SDK moves it inline, no transition
// on its place); pressing the square or a rail grows its thumb a step on the
// fast spring, and hovering it lifts the thumb's shadow. `stylex.when.*`
// compiles only inline, inside `stylex.create`.

/** On the square and the rails: pressing or hovering one reaches its thumb. */
export const colorPickerTrackMarker = stylex.defineMarker()

const forced = '@media (forced-colors: active)'
const canHover = '@media (hover: hover) and (pointer: fine)'
const reduced = '@media (prefers-reduced-motion: reduce)'
const color = 'var(--color-picker-color)'
const tailwindEase = 'cubic-bezier(0.4, 0, 0.2, 1)'
// An 8px checkerboard from one conic gradient, behind a translucent color.
const checker = () =>
	`conic-gradient(${colors.checkerA} 0 25%, ${colors.checkerB} 0 50%, ${colors.checkerA} 0 75%, ${colors.checkerB} 0)`
// The color over the checkerboard, so a translucent color reads as one.
const fill = () => `linear-gradient(${color}, ${color}), ${checker()}`
// A hairline that keeps a white or clear tile from vanishing into the surface.
const hairline = 'inset 0 0 0 1px rgba(127, 127, 127, 0.25)'
// The thumb's edge: a hairline round the white border, and a soft drop that
// lifts while the track is hovered.
const thumbShadow =
	'0 0 0 1px rgba(0, 0, 0, 0.12), 0 1px 3px rgba(0, 0, 0, 0.24)'
const thumbShadowLift =
	'0 0 0 1px rgba(0, 0, 0, 0.16), 0 2px 6px rgba(0, 0, 0, 0.28)'
// FF's 40% gray hover ring round a swatch.
const swatchHoverRing = 'rgba(127, 127, 127, 0.4)'

export const colorPickerStyles = stylex.create({
	/** UI SDK's root, the group: the panel's column. */
	root: {
		display: 'flex',
		flexDirection: 'column',
		gap: 16,
		boxSizing: 'border-box',
		minWidth: 0,
		fontFamily: font.sans,
		color: colors.foreground,
		opacity: { default: 1, ':is([data-disabled])': 0.5 },
	},
	/**
	 * The standalone card: FF's 280px panel, 12px in, on the raised surface
	 * (`surface()` composes the background and the hairline shadow).
	 */
	card: {
		width: 280,
		maxWidth: '100%',
		padding: 12,
		borderRadius: shape.container,
	},
	/** The panel inside a popover: as wide as the popover's body. */
	bare: { width: '100%' },
	/**
	 * The popover trigger's root: the group shrinks to its trigger, so it sits in
	 * a row of swatches or a toolbar.
	 */
	inline: {
		display: 'inline-flex',
		flexDirection: 'row',
		gap: 0,
		verticalAlign: 'middle',
	},
	/** The square: UI SDK's gradients, rounded on their own. */
	area: {
		position: 'relative',
		boxSizing: 'border-box',
		width: '100%',
		height: 156,
		flexShrink: 0,
		borderRadius: shape.small,
		backgroundImage: 'var(--color-area-background)',
		boxShadow: hairline,
		touchAction: 'none',
		userSelect: 'none',
		WebkitUserSelect: 'none',
		cursor: { default: 'crosshair', ':is([data-disabled])': 'default' },
	},
	/** UI SDK's canvas, for channels no gradient draws (OKLCH, sRGB). */
	canvas: {
		position: 'absolute',
		inset: 0,
		width: '100%',
		height: '100%',
		borderRadius: shape.small,
	},
	/** The rails' column: hue, then alpha. */
	rails: {
		display: 'flex',
		flexDirection: 'column',
		gap: 16,
	},
	/**
	 * A rail: UI SDK's gradient through the channel, the thumb on it. The
	 * element is the thumb's travel, 8px in from either end, so a thumb at 0 or
	 * 100% stays on the rail (FF's slider); the visible rail is its `::before`,
	 * reaching those 8px further out, with the gradient drawn over the travel
	 * alone. A hue rail repeats it into the ends (hue is a circle); the alpha
	 * rail ends clear on the left and opaque on the right, over the checkerboard.
	 */
	slider: {
		position: 'relative',
		boxSizing: 'border-box',
		width: 'auto',
		height: 18,
		marginInline: 8,
		flexShrink: 0,
		touchAction: 'none',
		userSelect: 'none',
		WebkitUserSelect: 'none',
		cursor: {
			default: 'ew-resize',
			':is([data-disabled], [data-readonly])': 'default',
		},
		'::before': {
			content: '""',
			position: 'absolute',
			insetBlock: 0,
			insetInline: -8,
			borderRadius: shape.small,
			boxShadow: hairline,
			backgroundImage:
				'var(--glaze-color-rail, var(--color-slider-background))',
			backgroundOrigin: 'content-box',
			backgroundClip: 'border-box',
			paddingInline: 8,
			boxSizing: 'border-box',
			backgroundRepeat: 'repeat-x',
			backgroundSize: '100% 100%',
			forcedColorAdjust: 'none',
		},
	},
	/** UI SDK supplies a full-saturation hue rail in the slider's direction. */
	hueRainbow: {
		'--glaze-color-rail':
			'var(--color-slider-spectrum, var(--color-slider-background))',
	},
	/** The alpha rail: the color fading in over the checkerboard. */
	alphaSlider: {
		'::before': {
			backgroundImage: `var(--color-slider-background), linear-gradient(to right, transparent calc(100% - 8px), rgb(from ${color} r g b / 1) calc(100% - 8px)), ${checker()}`,
			backgroundOrigin: 'content-box, border-box, border-box',
			backgroundRepeat: 'no-repeat, no-repeat, repeat',
			backgroundSize: '100% 100%, 100% 100%, 8px 8px',
		},
	},
	/**
	 * A thumb: a rounded square in the live color (over the checkerboard), a
	 * white border and a soft shadow. Centered on UI SDK's point; it grows a
	 * step while its track is pressed and lifts while it is hovered.
	 */
	thumb: {
		boxSizing: 'border-box',
		width: 18,
		height: 18,
		translate: '-50% -50%',
		// A rounded square: FF's mark radius (1px under the sharp shape).
		borderRadius: shape.mark,
		borderWidth: 2,
		borderStyle: 'solid',
		borderColor: 'white',
		backgroundImage: fill(),
		backgroundSize: '100% 100%, 8px 8px',
		backgroundPosition: 'center',
		boxShadow: {
			default: thumbShadow,
			[stylex.when.ancestor(':hover', colorPickerTrackMarker)]: {
				default: null,
				[canHover]: thumbShadowLift,
			},
		},
		scale: {
			default: 1,
			[stylex.when.ancestor(':active', colorPickerTrackMarker)]: 1.15,
			':active': 1.15,
			':is([data-disabled], [data-readonly])': 1,
		},
		transitionProperty: { default: 'scale, box-shadow', [reduced]: 'none' },
		transitionDuration: motion.fastSpringDuration,
		transitionTimingFunction: motion.fastSpringEasing,
		outlineStyle: { default: 'none', ':focus-visible': 'solid' },
		outlineWidth: 2,
		outlineOffset: 2,
		outlineColor: { default: brand.focusRing, [forced]: 'Highlight' },
		cursor: { default: 'grab', ':active': 'grabbing' },
		forcedColorAdjust: 'none',
	},
	/** A rail's thumb: a step smaller, riding the middle of its rail. */
	sliderThumb: {
		top: '50%',
		width: 16,
		height: 16,
	},
	/** The row of the format menu and the eyedropper; the value row. */
	row: {
		display: 'grid',
		gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
		gap: 8,
	},
	/** The fields' column: the format row over the value row. */
	fields: {
		display: 'flex',
		flexDirection: 'column',
		gap: 8,
	},
	/**
	 * The value row without a format menu: the eyedropper first, then the field
	 * and the alpha percent.
	 */
	rowWithDropper: {
		display: 'flex',
		alignItems: 'center',
	},
	/**
	 * The value row for a format longer than hex (`rgb()`, `hsl()`, `oklch()`):
	 * the field takes the room, the alpha percent keeps what it needs.
	 */
	rowWide: { gridTemplateColumns: 'minmax(0, 1fr) 56px' },
	/** One cell spanning the row (the field without alpha). */
	span: { gridColumn: '1 / -1' },
	/**
	 * FF's ghost field: no border, a hover fill and a pressed fill, the focus
	 * ring while the input inside has focus.
	 */
	field: {
		boxSizing: 'border-box',
		display: 'flex',
		alignItems: 'center',
		justifyContent: 'flex-start',
		flex: '1 1 0%',
		minWidth: 0,
		height: size.control,
		paddingInline: { default: 8, '@media (pointer: coarse)': 4 },
		borderRadius: shape.input,
		cursor: 'text',
		backgroundColor: {
			default: 'transparent',
			':hover': { default: null, [canHover]: colors.hover },
			':active': { default: colors.active, [canHover]: colors.active },
			':has(> :disabled)': 'transparent',
		},
		boxShadow: {
			default: null,
			':has(> :focus-visible)': `0 0 0 1px ${brand.focusRing}`,
		},
		outline: {
			default: null,
			[forced]: {
				default: null,
				':has(> :focus-visible)': '2px solid Highlight',
			},
		},
		transitionProperty: 'background-color, box-shadow',
		transitionDuration: motion.colorFade,
		transitionTimingFunction: tailwindEase,
	},
	/** The alpha field: the percent centered, the sign after it. */
	fieldCentered: { justifyContent: 'center' },
	/** An input inside a ghost field: bare text in tabular figures. */
	input: {
		flex: '1 1 auto',
		minWidth: 0,
		width: '100%',
		height: '100%',
		margin: 0,
		padding: 0,
		borderWidth: 0,
		backgroundColor: 'transparent',
		color: colors.foreground,
		colorScheme: colors.scheme,
		fontFamily: font.sans,
		// 16px under a coarse pointer keeps iOS from zooming on focus.
		fontSize: { default: size.text, '@media (pointer: coarse)': '16px' },
		lineHeight: size.bodyLine,
		fontVariationSettings: font.normal,
		fontVariantNumeric: 'tabular-nums',
		letterSpacing: 'inherit',
		// oxlint-disable-next-line glaze-stylex/focus-outline -- the ring is the field's, drawn through `:has(> :focus-visible)`
		outline: 'none',
		textOverflow: 'ellipsis',
		cursor: { default: 'text', ':disabled': 'default' },
	},
	/** Hex reads in capitals, as FF writes it. */
	inputHex: { textTransform: 'uppercase' },
	/** The alpha percent: as wide as its digits, right against its sign. */
	alphaInput: {
		flex: '0 1 auto',
		// As wide as its digits (`size={3}` where `field-sizing` is missing).
		width: 'auto',
		fieldSizing: 'content',
		minWidth: '1ch',
		textOverflow: 'clip',
		// UI SDK's channel field is a number input: no spin buttons.
		appearance: 'textfield',
		MozAppearance: 'textfield',
		'::-webkit-inner-spin-button': { WebkitAppearance: 'none', margin: 0 },
		'::-webkit-outer-spin-button': { WebkitAppearance: 'none', margin: 0 },
		maxWidth: '100%',
		textAlign: 'end',
	},
	/** The percent sign after the alpha's digits. */
	suffix: {
		flexShrink: 0,
		color: colors.foreground,
		fontSize: { default: size.text, '@media (pointer: coarse)': '16px' },
		lineHeight: size.bodyLine,
		fontVariantNumeric: 'tabular-nums',
		userSelect: 'none',
		pointerEvents: 'none',
	},
	/** The format menu's trigger: FF's ghost row, the chevron at its end. */
	formatTrigger: {
		boxSizing: 'border-box',
		display: 'flex',
		alignItems: 'center',
		justifyContent: 'space-between',
		gap: size.gap,
		width: '100%',
		minWidth: 0,
		height: size.control,
		margin: 0,
		paddingInline: size.px,
		borderWidth: 0,
		borderRadius: shape.input,
		fontFamily: font.sans,
		fontSize: size.text,
		lineHeight: size.bodyLine,
		fontVariationSettings: font.normal,
		color: {
			default: colors.mutedForeground,
			':hover': { default: null, [canHover]: colors.foreground },
			':is([aria-expanded="true"])': colors.foreground,
			':disabled': colors.mutedForeground,
		},
		backgroundColor: {
			default: 'transparent',
			':hover': { default: null, [canHover]: colors.hover },
			':active': { default: colors.active, [canHover]: colors.active },
			':is([aria-expanded="true"])': colors.active,
			':disabled': 'transparent',
		},
		cursor: { default: 'pointer', ':disabled': 'default' },
		outline: {
			default: 'none',
			':focus-visible': `1px solid ${brand.focusRing}`,
			[forced]: { default: null, ':focus-visible': '2px solid Highlight' },
		},
		transitionProperty: 'color, background-color',
		transitionDuration: motion.colorFade,
		transitionTimingFunction: tailwindEase,
	},
	/** The chevron: turns over while the menu is open (FF, 150ms). */
	formatChevron: {
		flexShrink: 0,
		width: 14,
		height: 14,
		color: colors.mutedForeground,
		rotate: {
			default: '0deg',
			[stylex.when.ancestor(':is([aria-expanded="true"])')]: '180deg',
		},
		transitionProperty: { default: 'rotate', [reduced]: 'none' },
		// FF duration-150: the moderate tier's CSS time (160ms) at 15/16.
		transitionDuration: `calc(${motion.moderateDuration} * 15 / 16)`,
		transitionTimingFunction: tailwindEase,
	},
	/** The format menu's popup: no wider than it needs. */
	formatContent: { minWidth: 140 },
	/** The eyedropper: hidden where the browser cannot pick from the screen. */
	eyeDropper: {
		width: '100%',
		display: { default: 'inline-flex', ':is([data-unsupported])': 'none' },
		alignItems: 'center',
		justifyContent: 'center',
	},
	/** The eyedropper in the value row: one control square. */
	eyeDropperSquare: { width: size.control, flexShrink: 0 },
	/** The pipette. */
	eyeDropperIcon: {
		display: 'block',
		flexShrink: 0,
		width: size.icon,
		height: size.icon,
	},
	/**
	 * The presets: FF's swatch strip, 36px cells with no gap under one gliding
	 * hover.
	 */
	swatches: {
		position: 'relative',
		display: 'flex',
		flexWrap: 'wrap',
		gap: 0,
		marginInline: -4,
		// oxlint-disable-next-line glaze-stylex/focus-outline -- the listbox is one tab stop whose focus lands on an option, which draws its own ring
		outline: 'none',
	},
	/**
	 * A preset cell: the tile 4px in, the hover fill a cell wide; selected, the
	 * foreground fills a band 2px in, which thins a pixel while pressed.
	 */
	swatchItem: {
		position: 'relative',
		zIndex: 1,
		boxSizing: 'border-box',
		display: 'flex',
		alignItems: 'center',
		justifyContent: 'center',
		width: 36,
		height: 36,
		padding: 4,
		borderRadius: shape.container,
		cursor: { default: 'pointer', ':is([data-disabled])': 'default' },
		outlineStyle: { default: 'none', ':focus-visible': 'solid' },
		outlineWidth: 1,
		outlineOffset: -1,
		outlineColor: { default: brand.focusRing, [forced]: 'Highlight' },
		'::before': {
			content: '""',
			position: 'absolute',
			inset: { default: 2, ':active': 3 },
			borderRadius: {
				default: `calc(${shape.container} - 2px)`,
				':active': `calc(${shape.container} - 3px)`,
			},
			backgroundColor: { default: colors.foreground, [forced]: 'Highlight' },
			opacity: {
				default: 0,
				':is([data-selected])': {
					default: 1,
					':hover': { default: null, [canHover]: 0.8 },
					':active': { default: 1, [canHover]: 1 },
				},
			},
			transitionProperty: 'opacity, inset, border-radius',
			transitionDuration: motion.colorFade,
			transitionTimingFunction: tailwindEase,
			pointerEvents: 'none',
		},
	},
	/** A preset's tile, filled from its cell's `--color-picker-color`. */
	swatchTile: {
		position: 'relative',
		display: 'block',
		boxSizing: 'border-box',
		width: 28,
		height: 28,
		borderRadius: shape.bg,
		backgroundImage: fill(),
		backgroundSize: '100% 100%, 8px 8px',
		boxShadow: hairline,
		pointerEvents: 'none',
		forcedColorAdjust: 'none',
	},
	/** The gliding hover under the presets (FF's surface 3px in). */
	swatchHighlight: { borderRadius: shape.container },
	/**
	 * A color swatch as a button (`colorSwatch()`, the popover's swatch trigger):
	 * the color over the checkerboard in a hairline; a ring 2px out on hover, in
	 * the accent while chosen (`aria-pressed`, `data-selected`), in the focus
	 * color under the keyboard.
	 */
	swatchButton: {
		position: 'relative',
		boxSizing: 'border-box',
		display: 'inline-block',
		flexShrink: 0,
		width: `calc(${size.control} - 8px)`,
		height: `calc(${size.control} - 8px)`,
		margin: 0,
		padding: 0,
		borderWidth: 0,
		borderRadius: shape.bg,
		backgroundImage: fill(),
		backgroundSize: '100% 100%, 8px 8px',
		boxShadow: hairline,
		cursor: { default: 'pointer', ':disabled': 'default' },
		outlineStyle: {
			default: 'solid',
			[forced]: { default: 'none', ':focus-visible': 'solid' },
		},
		outlineWidth: 2,
		outlineOffset: 2,
		outlineColor: {
			default: 'transparent',
			':hover': { default: null, [canHover]: swatchHoverRing },
			':is([aria-pressed="true"], [data-selected], [aria-expanded="true"])':
				brand.accent,
			':focus-visible': brand.focusRing,
			[forced]: 'Highlight',
		},
		opacity: { default: 1, ':disabled': 0.5 },
		transitionProperty: 'outline-color',
		// FF duration-100: the fast tier's CSS time (80ms) at 5/4.
		transitionDuration: `calc(${motion.fastDuration} * 5 / 4)`,
		transitionTimingFunction: tailwindEase,
		forcedColorAdjust: 'none',
	},
	/**
	 * UI SDK's swatch filling the popover's swatch trigger: the tile itself, so
	 * the button keeps its ring and the swatch names the color.
	 */
	swatchButtonTile: {
		display: 'block',
		width: '100%',
		height: '100%',
		borderRadius: 'inherit',
		backgroundImage: fill(),
		backgroundSize: '100% 100%, 8px 8px',
		boxShadow: hairline,
		forcedColorAdjust: 'none',
	},
	/** A swatch button's color, as UI SDK writes it on its parts. */
	swatchButtonColor: (value: string) => ({ '--color-picker-color': value }),
	/**
	 * The popover's field trigger (FF's): the label, the color's tile and its hex
	 * in a bordered row.
	 */
	fieldTrigger: {
		gap: 8,
		fontVariantNumeric: 'tabular-nums',
	},
	/**
	 * With a remove button the field trigger is a field of two segments (FF's
	 * `triggerShowRemove`, as DatePicker's): the border moves to this box, and
	 * one fluid hover glides between the open segment and the remove button.
	 * The segments sit 2px inside it (plus its 1px border).
	 */
	removableField: {
		position: 'relative',
		boxSizing: 'border-box',
		display: 'inline-flex',
		alignItems: 'center',
		height: size.control,
		padding: 2,
		borderWidth: 1,
		borderStyle: 'solid',
		borderColor: colors.border,
		borderRadius: shape.input,
		backgroundColor: 'transparent',
	},
	/** The open segment: the trigger's row with the field's hover under it. */
	segmentTrigger: {
		position: 'relative',
		zIndex: 1,
		height: '100%',
		paddingInline: `calc(${size.px} - 6px)`,
		borderRadius: `calc(${shape.input} - 3px)`,
		color: colors.foreground,
		backgroundColor: 'transparent',
		boxShadow: 'none',
	},
	/** The remove segment: a muted X, the foreground under the pointer. */
	removeSegment: {
		position: 'relative',
		zIndex: 1,
		display: 'inline-flex',
		alignItems: 'center',
		justifyContent: 'center',
		flexShrink: 0,
		// FF's w-7 (28px), w-6 compact (24px).
		width: `calc(${size.control} / 2 + 10px)`,
		height: '100%',
		margin: 0,
		padding: 0,
		borderWidth: 0,
		borderRadius: `calc(${shape.input} - 3px)`,
		backgroundColor: 'transparent',
		color: {
			default: colors.mutedForeground,
			':hover': { default: null, [canHover]: colors.foreground },
			':focus-visible': colors.foreground,
		},
		cursor: 'pointer',
		outlineStyle: { default: 'none', ':focus-visible': 'solid' },
		outlineWidth: 1,
		outlineOffset: -1,
		outlineColor: { default: 'transparent', ':focus-visible': brand.focusRing },
		transitionProperty: 'color',
		transitionDuration: motion.colorFade,
		transitionTimingFunction: tailwindEase,
	},
	removeIcon: { width: 14, height: 14, flexShrink: 0 },
	/** The fluid hover's pill between the segments, nested in the field. */
	segmentHighlight: { borderRadius: `calc(${shape.input} - 3px)` },
	/** The field trigger's label, muted. */
	triggerLabel: {
		color: colors.mutedForeground,
		paddingInline: 4,
	},
	/**
	 * UI SDK's swatch in the field trigger: the tile and the hex beside it read
	 * its `--color-picker-color` and its state.
	 */
	triggerSwatch: {
		display: 'inline-flex',
		alignItems: 'center',
		gap: 8,
	},
	/** The field trigger's tile. */
	triggerTile: {
		display: 'block',
		flexShrink: 0,
		width: 20,
		height: 20,
		borderRadius: shape.mark,
		backgroundImage: fill(),
		backgroundSize: '100% 100%, 8px 8px',
		boxShadow: hairline,
		forcedColorAdjust: 'none',
	},
	/** The popover's panel: FF's 280px panel width with its 12px inset. */
	popover: {
		width: { default: null, ':is([data-presentation="popover"])': 280 },
	},
	/** The popover's body: the panel's inset. */
	popoverBody: { padding: 12 },
})
