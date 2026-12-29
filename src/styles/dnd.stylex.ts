import * as stylex from '@stylexjs/stylex'

import { dndVars as v, dragSourceMarker } from './dnd-vars.stylex'
import { warning } from './status.stylex'
import {
	brand,
	colors,
	font,
	layer,
	media,
	motion,
	shadows,
	shape,
	size,
} from './tokens.stylex'

const canHover = '@media (hover: hover) and (pointer: fine)'

// Drag-and-drop visuals: Atlassian's Pragmatic drag and drop design guidelines
// (atlassian.design/components/pragmatic-drag-and-drop/design-guidelines and
// its react-drop-indicator package) re-tokenized to Fluid Functionalism. Glaze
// draws; the application's drag-and-drop library decides (src/styles/dnd.ts).
//
// Drop indicator geometry is pragmatic's: a 2px stroke, an 8px terminal ring
// (stroke × 4) centered on the line, which by default bleeds 4px past the
// item's leading edge, and the line centered in the gap between siblings.

const stroke = '2px'
const terminal = '8px'
const terminalRadius = '4px'
// (stroke - terminal) / 2: centers the ring on the line.
const terminalCross = '-3px'
const mainAxisOffset = () => `calc(-0.5 * (${v.gap} + ${stroke}))`
// Pragmatic's background-change curve (@atlaskit/motion easeInOut).
const targetEase = 'cubic-bezier(0.15, 1, 0.3, 1)'

const delayedGrab = stylex.keyframes({ to: { cursor: 'grab' } })

export const dndStyles = stylex.create({
	// ── Drop indicator line ────────────────────────────────────────────────
	line: {
		display: 'block',
		position: 'absolute',
		zIndex: 1,
		pointerEvents: 'none',
		backgroundColor: v.color,
		'::before': {
			content: '""',
			position: 'absolute',
			boxSizing: 'border-box',
			width: terminal,
			height: terminal,
			borderWidth: stroke,
			borderStyle: 'solid',
			borderColor: v.color,
			borderRadius: '50%',
		},
	},
	horizontal: {
		height: stroke,
		insetInlineEnd: 0,
		'::before': { insetInlineStart: `calc(-1 * ${terminal})` },
	},
	vertical: {
		width: stroke,
		bottom: 0,
		'::before': { top: `calc(-1 * ${terminal})` },
	},
	horizontalBleed: {
		insetInlineStart: `calc(${terminalRadius} + ${v.indent})`,
	},
	horizontalInset: { insetInlineStart: `calc(${terminal} + ${v.indent})` },
	horizontalBare: { insetInlineStart: v.indent },
	verticalBleed: { top: `calc(${terminalRadius} + ${v.indent})` },
	verticalInset: { top: `calc(${terminal} + ${v.indent})` },
	verticalBare: { top: v.indent },
	noTerminal: { '::before': { display: 'none' } },
	top: { top: mainAxisOffset(), '::before': { top: terminalCross } },
	bottom: { bottom: mainAxisOffset(), '::before': { bottom: terminalCross } },
	left: { left: mainAxisOffset(), '::before': { left: terminalCross } },
	right: { right: mainAxisOffset(), '::before': { right: terminalCross } },

	// ── Drop outline (combine / make-child) ────────────────────────────────
	outline: {
		position: 'absolute',
		insetBlock: 0,
		insetInlineEnd: 0,
		insetInlineStart: v.indent,
		zIndex: 1,
		pointerEvents: 'none',
		borderWidth: stroke,
		borderStyle: 'solid',
		borderColor: v.color,
		borderRadius: 'inherit',
	},

	// ── Tones ──────────────────────────────────────────────────────────────
	// Pragmatic's color.border.selected is Radix step 8, the focus-ring role.
	toneDefault: { [v.color]: brand.focusRing },
	toneBlocked: { [v.color]: warning.primary },
	geometry: (gap: string, indent: string) => ({
		[v.gap]: gap,
		[v.indent]: indent,
	}),

	// ── Drop target (an area that accepts the drop) ────────────────────────
	// The tint is a pseudo-element under the content (isolation + z-index -1),
	// so it layers over the area's own background without replacing it and
	// leaves cards inside on their own surface.
	target: {
		position: 'relative',
		isolation: 'isolate',
		outlineWidth: stroke,
		outlineStyle: 'solid',
		outlineColor: 'transparent',
		outlineOffset: '6px',
		'::before': {
			content: '""',
			position: 'absolute',
			inset: 0,
			zIndex: -1,
			borderRadius: 'inherit',
			pointerEvents: 'none',
			backgroundColor: 'transparent',
			transitionProperty: 'background-color',
			transitionDuration: {
				default: motion.slowDuration,
				[media.reduced]: '0ms',
			},
			transitionTimingFunction: targetEase,
		},
	},
	// Pragmatic's color.background.selected.hovered: the selected tint.
	targetOver: {
		'::before': {
			backgroundColor: colors.active,
		},
	},
	// Pragmatic's nested-level affordance: information tint plus an outline.
	targetGroup: {
		outlineColor: brand.focusRing,
		'::before': {
			backgroundColor: colors.hover,
		},
	},

	// ── Drag source (the item being dragged, left in place) ────────────────
	sourceDragging: { opacity: 0.4 },
	sourceGrab: { cursor: 'grab' },
	// Dragging as a secondary action: the grab cursor only after an 800ms hover.
	sourceGrabDelayed: {
		animationName: {
			default: null,
			':hover': { default: null, [canHover]: delayedGrab },
		},
		animationDuration: '0s',
		animationDelay: '800ms',
		animationFillMode: 'forwards',
	},

	// ── Drag preview (rendered into the native drag image container) ───────
	preview: {
		boxSizing: 'border-box',
		color: colors.foreground,
		backgroundColor: layer.popover,
		fontFamily: font.sans,
		fontSize: size.text,
		lineHeight: size.bodyLine,
	},
	previewItem: {
		maxWidth: 280,
		paddingBlock: 6,
		paddingInline: 10,
		borderRadius: shape.item,
		whiteSpace: 'nowrap',
		overflow: 'hidden',
		textOverflow: 'ellipsis',
		// The ring is inset so it survives the native image's clip at the box.
		boxShadow: shadows.shadow3Inset,
	},
	previewCard: {
		borderRadius: shape.container,
		boxShadow: shadows.shadow5,
	},

	// ── Drag handle (composes after button({ variant: 'ghost', iconOnly })) ─
	handle: { cursor: 'grab' },
	handleReveal: {
		opacity: {
			default: 1,
			[canHover]: {
				default: 0,
				[stylex.when.ancestor(':hover', dragSourceMarker)]: 1,
				[stylex.when.ancestor(':focus-within', dragSourceMarker)]: 1,
				':focus-visible': 1,
			},
		},
	},
})
