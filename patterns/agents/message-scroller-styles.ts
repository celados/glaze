import {
	brand,
	motion,
	shape,
	shadows,
	size,
} from '@celados/glaze/tokens.stylex'
import * as stylex from '@stylexjs/stylex'
export const messageScrollerStyles = stylex.create({
	root: { position: 'relative', minHeight: 0 },
	jumpRow: {
		position: 'absolute',
		insetInline: 0,
		bottom: 12,
		zIndex: 10,
		display: 'flex',
		justifyContent: 'center',
		pointerEvents: 'none',
	},
	jump: {
		pointerEvents: 'auto',
		borderRadius: shape.round,
		boxShadow: shadows.shadow2,
		opacity: 1,
		transform: 'scale(1) translateY(0)',
		transitionProperty: 'opacity, transform, background-color, color',
		transitionDuration: motion.moderateDuration,
		transitionTimingFunction: motion.moderateSpringEasing,
	},
	jumpHidden: {
		pointerEvents: 'none',
		opacity: 0,
		transform: 'scale(0.9) translateY(4px)',
		transitionDuration: `calc(${motion.moderateExit} * 1s)`,
	},
	// The ScrollArea root: as tall as the scroller's box.
	frame: { height: '100%', minHeight: 0 },
	// The ScrollArea viewport: the real scroller.
	viewport: {
		overscrollBehavior: 'contain',
		overflowAnchor: 'none',
		boxShadow: {
			default: 'none',
			':focus-visible': `inset 0 0 0 2px ${brand.focusRing}`,
		},
	},
	// With the rail, the rail is the scrollbar: the platform bar stays hidden.
	viewportRail: { scrollbarWidth: 'none' },
	viewportOverflow: { paddingRight: 40 },
	railRoot: { height: '100%', minHeight: 0, overflow: 'hidden' },
	previewContainer: { right: 32, left: 12 },
	preview: { marginRight: 4, width: 256, maxWidth: '100%' },
	card: { height: 80, overflow: 'hidden', padding: 12 },
	title: {
		display: '-webkit-box',
		WebkitBoxOrient: 'vertical',
		WebkitLineClamp: 1,
		overflow: 'hidden',
		fontSize: size.caption,
		lineHeight: '16px',
	},
	description: {
		display: '-webkit-box',
		WebkitBoxOrient: 'vertical',
		WebkitLineClamp: 2,
		overflow: 'hidden',
		fontSize: size.caption,
		lineHeight: '16px',
	},
	rail: {
		position: 'absolute',
		insetBlock: 12,
		right: 4,
		width: 28,
		alignContent: 'center',
		paddingBlock: 4,
	},
	railVisible: { pointerEvents: 'auto', opacity: 1 },
	railHidden: { pointerEvents: 'none', opacity: 0 },
	item: { width: 28, justifyContent: 'flex-end' },
	tick: { height: 1, width: 16, transformOrigin: 'right' },
})
