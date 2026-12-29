import {
	brand,
	colors,
	font,
	shadows,
	shape,
	size,
} from '@celados/glaze/tokens.stylex'
import * as stylex from '@stylexjs/stylex'

import { queuedCardMarker } from './queued-stack-marker.stylex'

const canHover = '@media (hover: hover) and (pointer: fine)'
const mix = (color: string, amount: string, into: string) =>
	`color-mix(in oklab, ${color} ${amount}, ${into})`
const ring = () => `0 0 0 1px ${brand.focusRing}`

// Styles for QueuedStack (queued-stack.tsx): FF's registry/blocks/queued-stack.
// Heights, offsets and z-order are per card and per pile state, set inline by
// the component.
export const queuedStackStyles = stylex.create({
	// Runtime values: the stack's offset, a card's height and layering, the
	// thumbnail overflow chip's size.
	stackBottom: (bottom: string) => ({ bottom }),
	height: (height: string) => ({ height }),
	cardBottom: (bottom: string) => ({ bottom }),
	cardRuntime: (
		height: string,
		zIndex: number,
		touchAction: string | null,
		pointerEvents: string,
	) => ({ height, zIndex, touchAction, pointerEvents }),
	moreSize: (size: string, borderRadius: string) => ({
		width: size,
		height: size,
		borderRadius,
	}),
	stack: {
		position: 'absolute',
		insetInline: 0,
		zIndex: 10,
		fontFamily: font.sans,
		lineHeight: 1.5,
	},
	bump: { position: 'absolute', inset: 0 },
	scrollRoot: {
		width: '100%',
		height: '100%',
	},
	scrollUnclipped: {
		overflow: 'visible',
	},
	scrollContent: {
		position: 'relative',
		width: '100%',
		minHeight: '100%',
	},
	// The head card's left gutter: the corner-down-right marker, and beside it
	// the total once cards overflow the peeks.
	gutter: {
		position: 'absolute',
		bottom: 0,
		left: 0,
		zIndex: 20,
		display: 'flex',
		alignItems: 'center',
		justifyContent: 'flex-end',
		gap: 4,
		boxSizing: 'border-box',
		width: 40,
		paddingRight: 4,
		color: colors.mutedForeground,
	},
	gutterButton: {
		position: 'absolute',
		bottom: 0,
		left: 0,
		zIndex: 20,
		display: 'flex',
		alignItems: 'center',
		justifyContent: 'center',
		width: 40,
		padding: 0,
		borderWidth: 0,
		borderRadius: shape.button,
		backgroundColor: 'transparent',
		color: {
			default: colors.mutedForeground,
			':hover': { default: null, [canHover]: colors.foreground },
		},
		outline: 'none',
		boxShadow: { default: null, ':focus-visible': ring() },
	},
	count: {
		pointerEvents: 'none',
		fontSize: 10,
		fontWeight: 600,
		lineHeight: 1,
		fontVariantNumeric: 'tabular-nums',
		color: colors.mutedForeground,
	},
	card: {
		position: 'absolute',
		bottom: 0,
		left: 40,
		right: 40,
		display: 'flex',
		alignItems: 'center',
		boxSizing: 'border-box',
		backgroundColor: mix(colors.accent, '32%', colors.background),
		borderRadius: shape.bg,
		boxShadow: {
			default: shadows.shadow3,
			':focus-visible': `${shadows.shadow3}, ${ring()}`,
		},
		fontSize: size.subtitle,
		color: colors.mutedForeground,
		userSelect: 'none',
		transformOrigin: 'bottom center',
		outline: 'none',
	},
	cardActive: { cursor: { default: 'grab', ':active': 'grabbing' } },
	cardPlain: { gap: 8, paddingLeft: 14, paddingRight: 6 },
	cardFiles: { gap: 8, paddingLeft: 8, paddingRight: 6 },
	cardCompactPlain: { gap: 6, paddingLeft: 12, paddingRight: 4 },
	cardCompactFiles: { gap: 6, paddingLeft: 6, paddingRight: 4 },
	files: {
		pointerEvents: 'none',
		display: 'flex',
		flexShrink: 0,
		alignItems: 'center',
		gap: 4,
	},
	more: {
		display: 'flex',
		alignItems: 'center',
		justifyContent: 'center',
		backgroundColor: mix(colors.background, '40%', 'transparent'),
		fontSize: 11,
		fontWeight: 500,
		fontVariantNumeric: 'tabular-nums',
		color: mix(colors.foreground, '80%', 'transparent'),
	},
	text: {
		pointerEvents: 'none',
		minWidth: 0,
		flexGrow: 1,
		overflow: 'hidden',
		textOverflow: 'ellipsis',
		whiteSpace: 'nowrap',
	},
	actions: {
		flexShrink: 0,
		alignItems: 'center',
		gap: 4,
		// Hover devices show the actions on the card's hover or when it holds
		// focus (FF `hidden group-hover/qm:flex`); touch has no hover, so they
		// stay shown there.
		display: {
			default: 'flex',
			[canHover]: {
				default: 'none',
				[stylex.when.ancestor(':hover', queuedCardMarker)]: 'flex',
				[stylex.when.ancestor(':focus-within', queuedCardMarker)]: 'flex',
			},
		},
	},
	action: {
		display: 'flex',
		flexShrink: 0,
		alignItems: 'center',
		justifyContent: 'center',
		width: 32,
		height: 32,
		padding: 0,
		borderWidth: 0,
		borderRadius: shape.button,
		backgroundColor: {
			default: 'transparent',
			':hover': { default: null, [canHover]: colors.hover },
		},
		color: {
			default: colors.mutedForeground,
			':hover': { default: null, [canHover]: colors.foreground },
		},
		cursor: 'pointer',
		outline: 'none',
		boxShadow: { default: null, ':focus-visible': ring() },
	},
	glyph: { display: 'block', flexShrink: 0 },
	srOnly: {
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
