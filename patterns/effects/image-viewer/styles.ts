import {
	brand,
	colors,
	fixed,
	font,
	motion,
	shape,
} from '@celados/glaze/tokens.stylex'
import * as stylex from '@stylexjs/stylex'

const canHover = '@media (hover: hover) and (pointer: fine)'
const ending = ':is([data-ending-style])'
const hidden = ':is([data-starting-style], [data-ending-style])'

// Derived from pinned beUI components/motion/morphing-lightbox.tsx (the
// "image-viewer" page). The thumbnail grid reads the foundation tokens; the
// lightbox is a dark stage over any theme, so its ink is the fixed white/black
// constants (the picture, not the page theme, is the subject).

// UI SDK keeps the dialog mounted while an animation runs on data-ending-style:
// this sentinel outlives the exit tween (`slow` exit) by a few frames, so the
// picture flies back to its thumbnail before the dialog leaves.
const retainExit = stylex.keyframes({
	from: { outlineOffset: 0 },
	to: { outlineOffset: 0.001 },
})
const exitDuration = () => `calc(${motion.slowExit} * 1s + 40ms)`
const onGlass = () => `color-mix(in oklab, ${fixed.white} 14%, transparent)`
const onGlassHover = () =>
	`color-mix(in oklab, ${fixed.white} 24%, transparent)`

export const imageViewerStyles = stylex.create({
	grid: {
		display: 'grid',
		gap: 12,
		width: '100%',
		margin: 0,
		padding: 0,
		listStyle: 'none',
	},
	columns: (count: number) => ({
		gridTemplateColumns: `repeat(${count}, minmax(0, 1fr))`,
	}),
	item: { display: 'contents' },
	ratio: (aspectRatio: string) => ({ aspectRatio }),
	thumb: {
		position: 'relative',
		display: 'block',
		overflow: 'hidden',
		margin: 0,
		padding: 0,
		borderWidth: 0,
		borderRadius: shape.panel,
		backgroundColor: colors.muted,
		cursor: 'zoom-in',
		outlineStyle: 'none',
		boxShadow: {
			default: 'none',
			':focus-visible': `0 0 0 2px ${colors.background}, 0 0 0 4px ${brand.focusRing}`,
		},
		transform: { default: 'none', ':active': 'scale(0.98)' },
		transitionProperty: 'transform',
		transitionDuration: motion.fastDuration,
	},
	thumbImage: {
		display: 'block',
		width: '100%',
		height: '100%',
		objectFit: 'cover',
		// The viewer owns the picture while it is open (data-viewer-origin).
		opacity: { default: 1, ':is([data-viewer-origin])': 0 },
		userSelect: 'none',
	},
	backdrop: {
		position: 'fixed',
		inset: 0,
		zIndex: 50,
		backgroundColor: `color-mix(in oklab, ${fixed.black} 90%, transparent)`,
		// FF's slow tier, as Glaze's Dialog backdrop.
		opacity: { default: 1, [hidden]: 0 },
		transitionProperty: 'opacity',
		transitionDuration: {
			default: motion.slowSpringDuration,
			[ending]: `calc(${motion.slowExit} * 1s)`,
		},
		transitionTimingFunction: {
			default: motion.slowSpringEasing,
			[ending]: 'ease-out',
		},
		pointerEvents: { default: 'auto', ':is([data-closed])': 'none' },
	},
	content: {
		position: 'fixed',
		inset: 0,
		zIndex: 50,
		boxSizing: 'border-box',
		width: 'auto',
		height: 'auto',
		maxWidth: 'none',
		maxHeight: 'none',
		margin: 0,
		borderWidth: 0,
		backgroundColor: 'transparent',
		display: 'flex',
		flexDirection: 'column',
		gap: 12,
		padding: 16,
		// oxlint-disable-next-line glaze-stylex/focus-outline -- dialog content, tabIndex=-1 programmatic focus only
		outline: 'none',
		fontFamily: font.sans,
		lineHeight: 1.5,
		color: fixed.white,
		animationName: { default: 'none', [ending]: retainExit },
		animationDuration: exitDuration(),
		pointerEvents: { default: 'auto', ':is([data-closed])': 'none' },
	},
	chrome: {
		display: 'flex',
		alignItems: 'center',
		justifyContent: 'space-between',
		gap: 12,
		flexShrink: 0,
		minHeight: 40,
	},
	group: { display: 'flex', alignItems: 'center', gap: 8 },
	viewport: {
		position: 'relative',
		flex: '1 1 0',
		minHeight: 0,
		display: 'flex',
		alignItems: 'center',
		justifyContent: 'center',
		overflow: 'hidden',
		// The attachment owns every gesture on the picture.
		touchAction: 'none',
		userSelect: 'none',
	},
	stage: {
		position: 'relative',
		flexShrink: 0,
		willChange: 'transform',
	},
	image: {
		display: 'block',
		width: '100%',
		height: '100%',
		borderRadius: shape.small,
		objectFit: 'contain',
		userSelect: 'none',
		willChange: 'transform',
	},
	control: {
		display: 'inline-flex',
		alignItems: 'center',
		justifyContent: 'center',
		flexShrink: 0,
		width: 40,
		height: 40,
		margin: 0,
		padding: 0,
		borderWidth: 0,
		borderRadius: 9999,
		backgroundColor: {
			default: onGlass(),
			':hover': { default: null, [canHover]: onGlassHover() },
		},
		color: fixed.white,
		cursor: 'pointer',
		outlineStyle: 'none',
		boxShadow: {
			default: 'none',
			':focus-visible': `0 0 0 2px ${fixed.black}, 0 0 0 4px ${brand.focusRing}`,
		},
		opacity: {
			default: 1,
			':disabled': 0.3,
			':is([aria-disabled="true"])': 0.3,
		},
		transitionProperty: 'background-color, opacity',
		transitionDuration: motion.colorFade,
	},
	controlIcon: { width: 18, height: 18 },
	counter: {
		fontSize: 13,
		fontVariantNumeric: 'tabular-nums',
		color: `color-mix(in oklab, ${fixed.white} 80%, transparent)`,
	},
	caption: {
		minWidth: 0,
		flex: '1 1 auto',
		textAlign: 'center',
		fontSize: 14,
		overflow: 'hidden',
		textOverflow: 'ellipsis',
		whiteSpace: 'nowrap',
	},
	spacer: { width: 40, height: 40, flexShrink: 0 },
	screenReader: {
		position: 'absolute',
		width: 1,
		height: 1,
		margin: -1,
		padding: 0,
		overflow: 'hidden',
		clip: 'rect(0 0 0 0)',
		whiteSpace: 'nowrap',
		borderWidth: 0,
	},
})
