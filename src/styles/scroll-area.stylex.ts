import * as stylex from '@stylexjs/stylex'

import { brand, colors, motion, shape } from './tokens.stylex'

// Fluid Functionalism's scroll area (registry/radix/scroll-area.tsx) on UI
// SDK's ScrollArea (docs/ui-sdk-migration/components/scroll-area.md).
//
// UI SDK positions the parts, hides the native scrollbar, sizes and moves the
// thumb (`--scroll-area-thumb-*`), keeps each scrollbar out of the corner
// (`--scroll-area-corner-*`) and says when a scrollbar should show
// (`data-visible`, by `type`, after its one `scrollHideDelay`). Every state
// here is CSS on those attributes and on `:hover`:
// - the track fades in on the moderate tier's time and out on its exit
//   tween; hidden, it lets presses through;
// - the thumb, an 8% overlay hairline, widens to 6px and darkens to 12% while
//   the pointer is over its track, and to 16% while dragged
//   (`data-dragging`);
// - forced colors draw the thumb in `CanvasText`.
// Right to left the vertical scrollbar sits on the left (UI SDK follows the
// page direction).

/** On the scrollbar: its thumb follows the track's own `:hover`. */
export const scrollbarMarker = stylex.defineMarker()

// Hover reacts to a mouse, never to a touch.
const canHover = '@media (hover: hover) and (pointer: fine)'
const forced = '@media (forced-colors: active)'
const visible = ':is([data-visible])'
const horizontal = ':is([data-orientation="horizontal"])'
const dragging = ':is([data-dragging])'
const tailwindEase = 'cubic-bezier(0.4, 0, 0.2, 1)'

// Token reads stay inside functions called in `stylex.create`, so the vars
// module is not kept in the runtime JS.
const moderateExit = () => `calc(${motion.moderateExit} * 1s)`
const ink = (percent: number) =>
	`color-mix(in srgb, ${colors.overlayInk} ${percent}%, transparent)`

export const scrollAreaStyles = stylex.create({
	/**
	 * UI SDK's root `<div>`: the frame (FF `relative overflow-hidden`); give it a
	 * size. A flush frame can opt into its parent's radius; inset scrollers
	 * must not clip their content to the surrounding surface's corners.
	 */
	root: {
		overflow: 'hidden',
	},
	/** The scroller: the root's full size, a ring inside it while focused. */
	viewport: {
		width: '100%',
		height: '100%',
		borderRadius: 'inherit',
		outlineStyle: {
			default: 'none',
			[forced]: { default: 'none', ':focus-visible': 'solid' },
		},
		outlineWidth: { default: null, [forced]: '2px' },
		outlineOffset: { default: null, [forced]: '-2px' },
		outlineColor: { default: null, [forced]: 'Highlight' },
		boxShadow: {
			default: 'none',
			':focus-visible': `inset 0 0 0 2px ${brand.focusRing}`,
		},
	},
	content: {},
	/**
	 * FF's track: a 10px hit target along the edge that fades with the thumb. The
	 * thumb sits 4px in from the track's ends.
	 */
	scrollbar: {
		display: 'flex',
		boxSizing: 'border-box',
		width: { default: 10, [horizontal]: 'auto' },
		height: { default: 'auto', [horizontal]: 10 },
		paddingBlock: { default: 4, [horizontal]: 0 },
		paddingInline: { default: 0, [horizontal]: 4 },
		alignItems: { default: null, [horizontal]: 'center' },
		justifyContent: { default: 'center', [horizontal]: 'flex-start' },
		touchAction: 'none',
		userSelect: 'none',
		opacity: { default: 0, [visible]: 1 },
		pointerEvents: { default: 'none', [visible]: 'auto' },
		transitionProperty: 'opacity',
		transitionDuration: {
			default: moderateExit(),
			[visible]: motion.moderateDuration,
		},
		transitionTimingFunction: 'cubic-bezier(0, 0, 0.2, 1)',
	},
	/**
	 * UI SDK's thumb, a 4px hairline that thickens to 6px under the pointer. UI
	 * SDK writes its length inline (`--scroll-area-thumb-height` / `-width`),
	 * which wins over the thickness here on that axis.
	 */
	thumb: {
		flexShrink: 0,
		borderRadius: shape.bg,
		width: {
			default: 4,
			[canHover]: {
				default: 4,
				[stylex.when.ancestor(':hover', scrollbarMarker)]: 6,
			},
		},
		height: {
			default: 4,
			[canHover]: {
				default: 4,
				[stylex.when.ancestor(':hover', scrollbarMarker)]: 6,
			},
		},
		backgroundColor: {
			default: ink(8),
			[dragging]: ink(16),
			[canHover]: {
				default: ink(8),
				[stylex.when.ancestor(':hover', scrollbarMarker)]: ink(12),
				[dragging]: ink(16),
			},
			[forced]: 'CanvasText',
		},
		forcedColorAdjust: 'none',
		transitionProperty: 'background-color, width, height',
		transitionDuration: motion.moderateDuration,
		transitionTimingFunction: tailwindEase,
	},
	/** The square between two scrollbars stays clear. */
	corner: {
		backgroundColor: 'transparent',
	},
})
