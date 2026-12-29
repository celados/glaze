import * as stylex from '@stylexjs/stylex'

import { brand, colors, font, motion, shape, size } from './tokens.stylex'

// Fluid Functionalism Switch (registry/radix/switch.tsx) on UI SDK's Switch
// (docs/ui-sdk-migration/dom-contract.md#switch). Three boxes: the frame (the
// labeled `<label>` row, or the switch itself when bare) is what the pointer
// hovers and presses; the switch is the track; the thumb rides on it.
//
// Every state is a selector on UI SDK's own attributes (`data-checked`,
// `data-disabled`, `data-readonly`) and on `:hover` / `:active` /
// `:focus-visible`, and every change is a CSS transition: the thumb travels
// and morphs on the `moderate` spring as `linear()`, colors fade in 80ms.
// JavaScript only drags the thumb (src/motion/fluid/switch.ts).
// `stylex.when.*` compiles only inline, inside `stylex.create`, so each use is
// written out.

/** On the frame and the track: hovering or pressing either shapes the thumb. */
export const switchMarker = stylex.defineMarker()

const tailwindEase = 'cubic-bezier(0.4, 0, 0.2, 1)'
// Hover reacts to a mouse, never to a touch (FF reads `pointerType`).
const canHover = '@media (hover: hover) and (pointer: fine)'
const checked = ':is([data-checked])'
// Not `:dir(rtl)`: Lightning CSS lowers it to a `:lang(...)` list under
// Glaze's targets, which a `dir="rtl"` attribute never matches.
const rtl = ':is([dir="rtl"] *)'
// The row looks at its switch (a direct child) for the states it shows.
const rowDisabled = ':has(> [data-slot="switch"][data-disabled])'
const rowReadOnly = ':has(> [data-slot="switch"][data-readonly])'
// 2px between a resting thumb and every track edge.
const inset = '2px'
// Forced colors (Windows contrast themes) replace every author color and drop
// box-shadow, which would leave track and thumb one color and the focus ring
// gone: there, both take system colors and the ring is an outline.
const forced = '@media (forced-colors: active)'
const disabled = ':is([data-disabled])'

// Token reads stay inside functions called in `stylex.create`, so the vars
// module is not kept in the runtime JS.
// Tailwind v4 rounded-full (`shape.round`), squared by the sharp shape.
const full = () => shape.round
// The thumb grows into a pill on hover and further on press, where it also
// squashes; checked, the extra width grows inward so the outer edge stays put.
const pill = () => `calc(${size.switchThumb} + ${size.switchPillExtend})`
const pressed = () => `calc(${size.switchThumb} + ${size.switchPressExtend})`
const squashed = () => `calc(${size.switchThumb} - ${size.switchPressShrink})`
// `translate` percentages are the thumb's own size: the checked offset follows
// its width as it morphs, and -50% centers it on any height.
const travel = () => `calc(${size.switchTrackWidth} - 2 * ${inset} - 100%) -50%`
const travelRtl = () =>
	`calc(100% + 2 * ${inset} - ${size.switchTrackWidth}) -50%`
// FF's off track on hover: the accent, 10% toward the overlay ink.
const offHover = () =>
	`color-mix(in oklab, ${colors.accent}, ${colors.overlayInk} 10%)`
// A colored ground's off track (an outline, see `outlineColor`) and thumb;
// unset on the page, FF's.
const offFill = () => stylex.firstThatWorks(brand.controlOff, colors.accent)
const offHoverFill = () =>
	stylex.firstThatWorks(brand.controlOffHover, offHover())
const offThumb = () =>
	stylex.firstThatWorks(brand.controlOffForeground, brand.controlOnForeground)

export const switchStyles = stylex.create({
	/** The labeled row: the whole row toggles (a `<label>` around the switch). */
	row: {
		position: 'relative',
		zIndex: 10,
		display: 'flex',
		alignItems: 'center',
		gap: size.gap,
		paddingInline: size.px,
		paddingBlock: size.switchRowPy,
		cursor: { default: 'pointer', [rowReadOnly]: 'default' },
		userSelect: 'none',
		// A drag on the row moves the thumb, not the page.
		touchAction: 'none',
		fontFamily: font.sans,
		lineHeight: 1.5,
		opacity: { default: null, [rowDisabled]: 0.5 },
		pointerEvents: { default: null, [rowDisabled]: 'none' },
	},
	/** The track: UI SDK's switch, a `<button role="switch">`. */
	track: {
		position: 'relative',
		flexShrink: 0,
		boxSizing: 'border-box',
		width: size.switchTrackWidth,
		height: size.switchTrackHeight,
		padding: 0,
		borderWidth: 0,
		borderRadius: full(),
		// The ring is the box-shadow below, on :focus-visible; in forced colors,
		// where box-shadow is dropped, the edge and the ring are outlines.
		// Off on a colored ground, the track is an outline of the ground's ink
		// (`brand.controlOffBorder`, an inner outline that leaves the geometry
		// alone); on the page and checked it is transparent.
		outlineStyle: 'solid',
		outlineWidth: {
			default: '2px',
			[forced]: { default: '1px', ':focus-visible': '2px' },
		},
		outlineOffset: {
			default: '-2px',
			[forced]: { default: '-1px', ':focus-visible': '2px' },
		},
		outlineColor: {
			default: stylex.firstThatWorks<string>(
				brand.controlOffBorder,
				'transparent',
			),
			[checked]: 'transparent',
			[forced]: {
				default: 'CanvasText',
				[disabled]: 'GrayText',
				':focus-visible': 'Highlight',
			},
		},
		cursor: { default: 'pointer', ':is([data-readonly])': 'default' },
		// Off is the accent (a ground's `controlOff`), on the control fill; each
		// darkens under the pointer, on the track itself or anywhere on its row.
		backgroundColor: {
			default: offFill(),
			[canHover]: {
				default: offFill(),
				':hover': offHoverFill(),
				[stylex.when.ancestor(':hover', switchMarker)]: offHoverFill(),
			},
			[checked]: {
				default: brand.controlOn,
				[canHover]: {
					default: brand.controlOn,
					':hover': brand.controlOnHover,
					[stylex.when.ancestor(':hover', switchMarker)]: brand.controlOnHover,
				},
				[forced]: { default: 'Highlight', [disabled]: 'GrayText' },
			},
			[forced]: 'Canvas',
		},
		// FF ring-1 + ring-offset-2 in the background color, parting it from the track.
		boxShadow: {
			default: null,
			':focus-visible': `0 0 0 2px ${colors.background}, 0 0 0 3px ${brand.focusRing}`,
		},
		transitionProperty: 'background-color',
		transitionDuration: motion.colorFade,
		transitionTimingFunction: tailwindEase,
	},
	/** A bare track (no `label`) is its own frame: it takes the disabled look. */
	bare: {
		opacity: { default: null, ':is([data-disabled])': 0.5 },
		// Bare, the track is the frame: a finger drag moves the thumb, not the
		// page (a pan would cancel the pointer mid-drag).
		touchAction: 'none',
	},
	thumb: {
		position: 'absolute',
		top: '50%',
		insetInlineStart: inset,
		display: 'block',
		// A press is hovered too where a pointer hovers: it is restated in that
		// branch so it outranks the pill.
		width: {
			default: size.switchThumb,
			[stylex.when.ancestor(':active', switchMarker)]: pressed(),
			[canHover]: {
				default: size.switchThumb,
				[stylex.when.ancestor(':hover', switchMarker)]: pill(),
				[stylex.when.ancestor(':active', switchMarker)]: pressed(),
			},
		},
		height: {
			default: size.switchThumb,
			[stylex.when.ancestor(':active', switchMarker)]: squashed(),
		},
		translate: {
			default: '0 -50%',
			[checked]: { default: travel(), [rtl]: travelRtl() },
		},
		borderRadius: full(),
		// White on the page (`brand.controlOnForeground`); a tint or solid
		// ground puts the ground's own color on its ink track, and the ink on
		// its off outline (`brand.controlOffForeground`).
		backgroundColor: {
			default: offThumb(),
			[forced]: { default: 'CanvasText', [disabled]: 'GrayText' },
			[checked]: {
				default: brand.controlOnForeground,
				[forced]: { default: 'HighlightText', [disabled]: 'Canvas' },
			},
		},
		boxShadow: '0 1px 3px 0 rgb(0 0 0 / 0.1), 0 1px 2px -1px rgb(0 0 0 / 0.1)',
		// Interruptible: a transition retargets from wherever the thumb is.
		// Reduced motion keeps the size morph and drops the travel.
		transitionProperty: {
			default: 'translate, width, height',
			'@media (prefers-reduced-motion: reduce)': 'width, height',
		},
		// The generated `moderate` spring (scripts/generate-motion-tokens.mjs),
		// so a motion theme retunes the travel, the hover stretch and the press.
		transitionDuration: motion.moderateSpringDuration,
		transitionTimingFunction: motion.moderateSpringEasing,
	},
	label: {
		fontSize: size.text,
		lineHeight: size.bodyLine,
		color: {
			default: colors.mutedForeground,
			[stylex.when.siblingBefore(checked, switchMarker)]: colors.foreground,
		},
		textBoxTrim: 'trim-both',
		textBoxEdge: 'cap alphabetic',
		transitionProperty: 'color',
		transitionDuration: motion.colorFade,
		transitionTimingFunction: tailwindEase,
	},
})
