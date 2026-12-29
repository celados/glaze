import {
	colors,
	font,
	media,
	motion,
	shadows,
	shape,
	size,
} from '@celados/glaze/tokens.stylex'
import * as stylex from '@stylexjs/stylex'

const canHover = '@media (hover: hover) and (pointer: fine)'

// FF primary hover: the ink at 90% (button.stylex.ts).
const hoverPrimary = () =>
	`color-mix(in oklab, ${colors.foreground} 90%, transparent)`
// Art: the brushed-metal ramp, sheen and bevel of MetallicButton read the same
// in every theme.
const metallic = {
	ramp: 'linear-gradient(105deg, #111 0%, #737373 14%, #fafafa 26%, #525252 38%, #0a0a0a 50%, #a3a3a3 64%, #fff 75%, #404040 87%, #111 100%)',
	sheen:
		'linear-gradient(90deg, transparent, rgb(255 255 255 / 0.5) 48%, transparent)',
	bevel:
		'inset 0 1px 0 rgb(255 255 255 / 0.28), inset 0 -1px 0 rgb(0 0 0 / 0.16)',
} as const
const spinnerRotation = stylex.keyframes({
	from: { rotate: '0deg' },
	to: { rotate: '360deg' },
})

export const buttonStyles = stylex.create({
	root: {
		display: 'inline-flex',
		alignItems: 'center',
		justifyContent: 'center',
		fontVariationSettings: font.normal,
		fontFamily: font.sans,
		padding: 0,
		userSelect: 'none',
		whiteSpace: 'nowrap',
		cursor: 'pointer',
		transitionProperty:
			'color, background-color, border-color, outline-color, text-decoration-color, fill, stroke',
		transitionDuration: motion.colorFade,
		transitionTimingFunction: 'cubic-bezier(0.4, 0, 0.2, 1)',
		pointerEvents: { default: null, ':disabled': 'none' },
		opacity: { default: null, ':disabled': 0.5 },
	},
	link: { textDecoration: 'none' },
	primary: {
		backgroundColor: {
			default: colors.foreground,
			':hover': { default: null, [canHover]: hoverPrimary() },
		},
		color: colors.background,
	},
	secondary: {
		borderWidth: 1,
		borderColor: colors.border,
		backgroundColor: colors.card,
		color: colors.foreground,
	},
	ghost: {
		color: {
			default: colors.mutedForeground,
			':hover': { default: null, [canHover]: colors.foreground },
		},
		backgroundColor: {
			default: 'transparent',
			':hover': { default: null, [canHover]: colors.hover },
		},
	},
	outline: {
		borderWidth: 1,
		borderColor: colors.border,
		backgroundColor: {
			default: 'transparent',
			':hover': { default: null, [canHover]: colors.hover },
		},
		color: colors.foreground,
	},
	sm: {
		height: 32,
		gap: 6,
		borderRadius: 9999,
		paddingInline: 12,
		fontSize: size.caption,
		lineHeight: '16px',
	},
	md: {
		height: 40,
		gap: 8,
		borderRadius: 9999,
		paddingInline: 20,
		fontSize: size.subtitle,
		lineHeight: '20px',
	},
	lg: {
		height: 48,
		gap: 8,
		borderRadius: 9999,
		paddingInline: 24,
		fontSize: size.title,
		lineHeight: '24px',
	},
	icon: { height: 32, width: 32, borderRadius: shape.item },
	rippleRoot: { position: 'relative', overflow: 'hidden' },
	rippleViewport: {
		pointerEvents: 'none',
		position: 'absolute',
		inset: 0,
		overflow: 'hidden',
		borderRadius: 'inherit',
	},
	ripple: {
		pointerEvents: 'none',
		position: 'absolute',
		borderRadius: '50%',
		backgroundColor: 'currentColor',
		transform: 'translate(-50%, -50%)',
	},
	preview: {
		display: 'flex',
		flexDirection: 'column',
		alignItems: 'center',
		gap: 24,
	},
	row: {
		display: 'flex',
		flexWrap: 'wrap',
		alignItems: 'center',
		justifyContent: 'center',
		gap: 12,
	},
	iconGlyph: { width: 16, height: 16, flexShrink: 0 },
	metallicRoot: {
		position: 'relative',
		isolation: 'isolate',
		overflow: 'hidden',
		borderWidth: 0,
		backgroundColor: {
			default: 'transparent',
			':hover': { default: null, [canHover]: 'transparent' },
		},
		color: {
			default: colors.foreground,
			':hover': { default: null, [canHover]: colors.foreground },
		},
		boxShadow: shadows.shadow5,
	},
	metallicIconSize: { borderRadius: 9999 },
	metallicSilver: {
		pointerEvents: 'none',
		position: 'absolute',
		insetBlock: 0,
		insetInlineStart: '-18%',
		zIndex: 0,
		width: '136%',
		borderRadius: 'inherit',
		backgroundImage: metallic.ramp,
	},
	metallicShimmer: {
		pointerEvents: 'none',
		position: 'absolute',
		insetBlock: 0,
		insetInlineStart: '-58%',
		zIndex: 1,
		width: '52%',
		transform: 'translateX(0) skewX(-12deg)',
		backgroundImage: metallic.sheen,
		opacity: 0.5,
		filter: 'blur(3px)',
		mixBlendMode: 'screen',
	},
	metallicInner: {
		pointerEvents: 'none',
		position: 'absolute',
		inset: 2,
		zIndex: 2,
		borderRadius: 'inherit',
		backgroundColor: colors.background,
	},
	metallicInnerHover: {
		backgroundColor: `color-mix(in oklab, ${colors.muted} 40%, transparent)`,
	},
	metallicEdge: {
		pointerEvents: 'none',
		position: 'absolute',
		inset: 2,
		zIndex: 3,
		borderRadius: 'inherit',
		boxShadow: metallic.bevel,
	},
	metallicContent: {
		position: 'relative',
		zIndex: 4,
		display: 'inline-flex',
		alignItems: 'center',
		justifyContent: 'center',
		gap: 8,
	},
	metallicSmallIcon: { width: 14, height: 14 },
	metallicPreview: {
		display: 'flex',
		flexWrap: 'wrap',
		alignItems: 'center',
		justifyContent: 'center',
		gap: 12,
		paddingInline: 24,
		paddingBlock: 40,
	},
	magneticPreview: {
		display: 'flex',
		flexWrap: 'wrap',
		alignItems: 'center',
		justifyContent: 'center',
		gap: 16,
	},
	magneticWrapper: { display: 'inline-block' },
	statefulContent: {
		position: 'relative',
		display: 'inline-flex',
		// The foundation Button trims its label to the cap box; a taller
		// inline-flex row would otherwise sit on the baseline, above center.
		verticalAlign: 'middle',
		alignItems: 'center',
		justifyContent: 'center',
		overflow: 'hidden',
	},
	statefulIconSlot: {
		display: 'inline-grid',
		flexShrink: 0,
		placeItems: 'center',
		overflow: 'hidden',
		width: 24,
	},
	statefulIconLeft: { order: -1 },
	statefulTextSlot: {
		position: 'relative',
		display: 'inline-block',
		overflow: 'hidden',
		whiteSpace: 'nowrap',
		verticalAlign: 'bottom',
	},
	statefulMeasure: {
		visibility: 'hidden',
		display: 'inline-block',
		whiteSpace: 'nowrap',
	},
	statefulText: {
		position: 'absolute',
		insetBlockStart: 0,
		insetInlineStart: 0,
		display: 'inline-block',
		whiteSpace: 'pre',
	},
	statefulLetter: {
		display: 'inline-block',
		whiteSpace: 'pre',
		willChange: 'opacity, filter, transform',
	},
	statefulSrOnly: {
		position: 'absolute',
		width: 1,
		height: 1,
		padding: 0,
		margin: -1,
		overflow: 'hidden',
		clipPath: 'inset(50%)',
		whiteSpace: 'nowrap',
		borderWidth: 0,
	},
	statefulSpinner: {
		width: 16,
		height: 16,
		animationName: { default: spinnerRotation, [media.reduced]: 'none' },
		animationDuration: '1s',
		animationTimingFunction: 'linear',
		animationIterationCount: 'infinite',
	},
	statefulGlyph: { width: 16, height: 16 },
	statefulPreview: {
		display: 'flex',
		flexDirection: 'column',
		alignItems: 'center',
		gap: 12,
	},
})
