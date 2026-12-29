import * as stylex from '@stylexjs/stylex'

import { danger, info, success, warning } from './status.stylex'
import { colors, font, motion, shape, size } from './tokens.stylex'

// The Fluid toast stack on UI SDK's Toast (docs/ui-sdk-migration/components/toast.md).
// UI SDK owns the queue, the timers and their pauses, the announcements (its
// own live regions), the F6 hotkey, Escape, swiping, and the stack's numbers:
// it writes `--toast-front-height`, `--toast-stack-height` and
// `--toast-count` on the region and `--toast-index`, `--toast-offset`,
// `--toast-height` and `--toast-swipe-x` / `-y` on each toast, and marks
// `data-front`, `data-expanded`, `data-swiping` and `data-starting-style` /
// `data-ending-style`. Glaze reads them to lay out the stack (UI SDK's
// Styling section, in StyleX): the toasts sit absolutely in the region, the
// newest in front; collapsed, the ones behind peek out by their index and
// shrink; expanded (hovered, focused, or `expanded`), each moves by its
// offset. Nothing here sets a `--toast-*` variable.

const top = ':is([data-side="top"] *)'
const start = ':is([data-align="start"])'
const center = ':is([data-align="center"])'
const end = ':is([data-align="end"])'
const regionTop = ':is([data-side="top"])'
const expanded = ':is([data-expanded])'
const behind = ':not([data-front], [data-expanded])'
const enteringFront = ':is([data-starting-style][data-front])'
const leaving =
	':is([data-starting-style]:not([data-front]), [data-ending-style])'
const swiping = ':is([data-swiping])'
const reduced = '@media (prefers-reduced-motion: reduce)'
const forced = '@media (forced-colors: active)'
const canHover = '@media (hover: hover) and (pointer: fine)'
/** The gap between expanded toasts, and how far each one behind peeks out. */
const gap = '10px'

export const toastStyles = stylex.create({
	// The region: a popover in the top layer (UI SDK), with no geometry of its
	// own: Glaze pins it to its side and alignment, 24px from the edges.
	region: {
		position: 'fixed',
		boxSizing: 'border-box',
		width: 'min(356px, calc(100vw - 32px))',
		height: {
			default: 'var(--toast-front-height)',
			[expanded]: `calc(var(--toast-stack-height) + (var(--toast-count) - 1) * ${gap})`,
		},
		margin: 0,
		padding: 0,
		borderWidth: 0,
		backgroundColor: 'transparent',
		overflow: 'visible',
		inset: 'auto',
		top: { default: null, [regionTop]: 24 },
		bottom: {
			default: 'calc(24px + var(--keyboard-inset, 0px))',
			[regionTop]: 'auto',
		},
		insetInlineStart: { default: null, [start]: 24, [center]: '50%' },
		insetInlineEnd: { default: null, [end]: 24 },
		translate: { default: null, [center]: '-50% 0' },
		fontFamily: font.sans,
		fontSize: size.text,
		lineHeight: size.bodyLine,
		color: colors.foreground,
		transitionProperty: 'height',
		transitionDuration: motion.moderateDuration,
		transitionTimingFunction: 'ease-out',
	},
	toast: {
		position: 'absolute',
		insetInline: 0,
		// `auto`, not `null`: a toast pinned to both edges stretches to the
		// region, and UI SDK would measure that as its height.
		bottom: { default: 0, [top]: 'auto' },
		top: { default: 'auto', [top]: 0 },
		zIndex: 'calc(100 - var(--toast-index))',
		boxSizing: 'border-box',
		display: 'flex',
		alignItems: 'flex-start',
		gap: 12,
		margin: 0,
		paddingBlock: 12,
		paddingInline: 16,
		overflow: 'hidden',
		height: {
			default: 'var(--toast-height)',
			[behind]: 'var(--toast-front-height)',
		},
		borderWidth: { default: 0, [forced]: 1 },
		borderStyle: 'solid',
		borderColor: { default: 'transparent', [forced]: 'CanvasText' },
		borderRadius: shape.container,
		userSelect: 'none',
		// oxlint-disable-next-line glaze-stylex/focus-outline -- a toast is focused by F6 and Tab; the ring is the outline below
		outline: {
			default: 'none',
			':focus-visible': `2px solid ${colors.foreground}`,
		},
		outlineOffset: 2,
		// Collapsed: each toast behind peeks out by `gap` and shrinks 5% a step.
		// Expanded: each moves past the ones in front. A swipe adds its travel.
		translate: {
			default: `var(--toast-swipe-x, 0px) calc(var(--toast-index) * -${gap} + var(--toast-swipe-y, 0px))`,
			[top]: `var(--toast-swipe-x, 0px) calc(var(--toast-index) * ${gap} + var(--toast-swipe-y, 0px))`,
			[expanded]: {
				default: `var(--toast-swipe-x, 0px) calc(-1 * (var(--toast-offset) + var(--toast-index) * ${gap}) + var(--toast-swipe-y, 0px))`,
				[top]: `var(--toast-swipe-x, 0px) calc(var(--toast-offset) + var(--toast-index) * ${gap} + var(--toast-swipe-y, 0px))`,
			},
			// The newest enters from beyond the edge it sits on.
			[enteringFront]: {
				default: 'var(--toast-swipe-x, 0px) 100%',
				[top]: 'var(--toast-swipe-x, 0px) -100%',
				[reduced]: null,
			},
		},
		scale: {
			default: 'calc(1 - var(--toast-index) * 0.05)',
			[expanded]: 1,
		},
		opacity: { default: 1, [leaving]: 0 },
		// The `slow` spring for the stack's moves, none for the first frame and
		// while a finger drags it; reduced motion keeps only the fades.
		transitionProperty: {
			default: 'translate, scale, opacity, height',
			[reduced]: 'opacity',
		},
		transitionDuration: {
			default: motion.slowSpringDuration,
			':is([data-ending-style])': `calc(${motion.slowExit} * 1s)`,
			':is([data-starting-style])': '0s',
			[swiping]: '0s',
		},
		transitionTimingFunction: {
			default: motion.slowSpringEasing,
			':is([data-ending-style])': 'ease-out',
		},
	},
	glyph: {
		display: 'block',
		flexShrink: 0,
		width: 18,
		height: 18,
		marginBlock: 1,
		color: {
			default: colors.mutedForeground,
			':is([data-type="success"] *)': success.primary,
			':is([data-type="info"] *)': info.primary,
			':is([data-type="warning"] *)': warning.primary,
			':is([data-type="error"] *)': danger.primary,
			[forced]: 'CanvasText',
		},
	},
	glyphStroke: { stroke: colors.background },
	text: {
		display: 'flex',
		flexDirection: 'column',
		gap: 2,
		minWidth: 0,
		flexGrow: 1,
		flexShrink: 1,
		flexBasis: '0%',
	},
	title: {
		color: colors.foreground,
		fontVariationSettings: font.semibold,
		overflowWrap: 'anywhere',
	},
	description: {
		color: colors.mutedForeground,
		overflowWrap: 'anywhere',
		textWrap: 'pretty',
	},
	actions: {
		display: 'flex',
		alignItems: 'center',
		gap: 4,
		flexShrink: 0,
		alignSelf: 'center',
	},
	close: {
		display: 'inline-flex',
		alignItems: 'center',
		justifyContent: 'center',
		flexShrink: 0,
		width: 20,
		height: 20,
		padding: 0,
		borderWidth: 0,
		borderRadius: shape.small,
		backgroundColor: {
			default: 'transparent',
			[canHover]: { default: 'transparent', ':hover': colors.hover },
		},
		color: colors.mutedForeground,
		cursor: 'pointer',
		outline: {
			default: 'none',
			':focus-visible': `2px solid ${colors.foreground}`,
		},
	},
	closeGlyph: { display: 'block', width: 14, height: 14 },
})
