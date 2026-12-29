import * as stylex from '@stylexjs/stylex'

import { brand, colors, motion, shape } from './tokens.stylex'

// The Fluid carousel on UI SDK's Carousel (docs/ui-sdk-migration/components/
// carousel.md). UI SDK's Styling section: slides size themselves (a basis per
// view, the gap on the content), the viewport writes its own scroll styles
// inline, `data-disabled` marks Previous and Next at their ends,
// `data-selected` the current indicator, `data-playing` / `data-paused` the
// root while it rotates, and `--carousel-interval` times a progress bar. The
// steps and the play toggle are the Button recipe (stylex/button).

const forced = '@media (forced-colors: active)'
const tailwindEase = 'cubic-bezier(0.4, 0, 0.2, 1)'
const gap = 12

// FF slides the fill in from the start rather than scaling it, which would
// squash its rounded end: at 0 one dot's worth shows, at 1 it covers the pill.
const fill = stylex.keyframes({
	from: { transform: 'translateX(calc(-100% + 6px))' },
	to: { transform: 'translateX(0)' },
})
const fillRtl = stylex.keyframes({
	from: { transform: 'translateX(calc(100% - 6px))' },
	to: { transform: 'translateX(0)' },
})

export const carouselStyles = stylex.create({
	root: {
		display: 'flex',
		flexDirection: 'column',
		gap: 12,
		minWidth: 0,
		width: '100%',
	},
	viewport: {
		minWidth: 0,
		borderRadius: shape.panel,
		scrollbarWidth: 'none',
		outline: {
			default: 'none',
			':focus-visible': `2px solid ${brand.focusRing}`,
			[forced]: { default: 'none', ':focus-visible': '2px solid Highlight' },
		},
		outlineOffset: 2,
	},
	content: {
		display: 'flex',
		flexDirection: {
			default: 'row',
			':is([data-orientation="vertical"])': 'column',
		},
		gap,
	},
	// One view holds `perView` slides, the gaps taken out of their bases.
	item: (perView: number) => ({
		minWidth: 0,
		flexBasis: `calc((100% - ${(perView - 1) * gap}px) / ${perView})`,
	}),
	controls: {
		display: 'flex',
		alignItems: 'center',
		justifyContent: 'center',
		gap: 8,
	},
	glyph: {
		display: 'block',
		width: 16,
		height: 16,
		transform: { default: null, ':is([dir="rtl"] *)': 'scaleX(-1)' },
	},
	indicators: {
		// The sliding hover's box (`indicatorHighlight`). No gap: the dots'
		// padding spaces them (12px between dots), so the hover never drops out
		// between two hit areas.
		position: 'relative',
		display: 'flex',
		alignItems: 'center',
		justifyContent: 'center',
	},
	// FF CarouselDots: each indicator is an 18px round hit area (6px padding on
	// every side) around its dot; the current dot stretches into a pill,
	// filled while the carousel rotates, over its interval.
	indicator: {
		position: 'relative',
		zIndex: 1,
		display: { default: 'flex', ':is([hidden])': 'none' },
		alignItems: 'center',
		padding: 6,
		margin: 0,
		borderWidth: 0,
		borderRadius: 999,
		backgroundColor: 'transparent',
		cursor: 'pointer',
		outline: {
			default: 'none',
			[forced]: { default: 'none', ':focus-visible': '2px solid Highlight' },
		},
		boxShadow: {
			default: null,
			':focus-visible': `0 0 0 1px ${brand.focusRing}`,
		},
	},
	// The dot: FF's 6px, a 24px pill while current, on the foreground at 15%.
	indicatorDot: {
		position: 'relative',
		display: 'block',
		width: { default: 6, ':is([data-selected] > *)': 24 },
		height: 6,
		borderRadius: 999,
		overflow: 'hidden',
		backgroundColor: {
			default: `color-mix(in oklab, ${colors.foreground} 15%, transparent)`,
			[forced]: 'ButtonText',
		},
		transitionProperty: 'width',
		transitionDuration: motion.moderateDuration,
		transitionTimingFunction: tailwindEase,
	},
	/**
	 * FF CarouselDots' hover: one round surface that glides between the dots'
	 * hit areas on the `fast` spring (`attachFluidHover` on the group).
	 */
	indicatorHighlight: {
		borderRadius: 999,
	},
	// The current pill's darker fill (FF: the foreground at 40%), a direct
	// child of the dot.
	indicatorFill: {
		position: 'absolute',
		inset: 0,
		borderRadius: 'inherit',
		backgroundColor: {
			default: `color-mix(in oklab, ${colors.foreground} 40%, transparent)`,
			[forced]: 'Highlight',
		},
		transform: {
			default: 'translateX(-100%)',
			':is([dir="rtl"] *)': 'translateX(100%)',
			':is([data-selected] > * > *)': 'translateX(0)',
		},
		animationName: {
			default: null,
			':is([data-playing] [data-selected] > * > *)': fill,
			':is([dir="rtl"] [data-playing] [data-selected] > * > *)': fillRtl,
			'@media (prefers-reduced-motion: reduce)': null,
		},
		animationDuration: 'var(--carousel-interval)',
		animationTimingFunction: 'linear',
		animationPlayState: {
			default: 'running',
			':is([data-paused] *)': 'paused',
		},
	},

	visuallyHidden: {
		position: 'absolute',
		width: 1,
		height: 1,
		margin: -1,
		padding: 0,
		overflow: 'hidden',
		clipPath: 'inset(50%)',
		whiteSpace: 'nowrap',
		borderWidth: 0,
	},
})
