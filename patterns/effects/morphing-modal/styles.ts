import {
	brand,
	colors,
	font,
	media,
	metrics,
	motion,
	shadows,
	shape,
	size,
} from '@celados/glaze/tokens.stylex'
import { danger } from '@celados/glaze/tokens/status.stylex'
import * as stylex from '@stylexjs/stylex'

const canHover = '@media (hover: hover) and (pointer: fine)'
const ending = ':is([data-ending-style])'

const backdropIn = stylex.keyframes({
	from: { opacity: 0 },
	to: { opacity: 1 },
})
const backdropOut = stylex.keyframes({
	from: { opacity: 1 },
	to: { opacity: 0 },
})
const exitBottom = stylex.keyframes({
	to: { opacity: 0, transform: 'translateY(40px) scale(0.98)' },
})
const exitCenter = stylex.keyframes({
	to: { opacity: 0, transform: 'translateY(20px) scale(0.98)' },
})
export const modalStyles = stylex.create({
	backdrop: {
		position: 'fixed',
		inset: 0,
		zIndex: 80,
		backgroundColor: `color-mix(in oklch, ${colors.background} 5%, transparent)`,
		backdropFilter: 'blur(14px) saturate(140%)',
		animationName: { default: backdropIn, [ending]: backdropOut },
		animationDuration: '0.2s',
		animationTimingFunction: 'cubic-bezier(0.16, 1, 0.3, 1)',
		animationFillMode: 'both',
		pointerEvents: { default: 'auto', ':is([data-closed])': 'none' },
	},
	// The dialog box itself, placed where the old positioner put it: centered
	// across, 16px clear of the edges, its height set by ./motion.ts.
	panel: {
		pointerEvents: { default: 'auto', ':is([data-closed])': 'none' },
		position: 'fixed',
		zIndex: 80,
		left: 16,
		right: 16,
		boxSizing: 'border-box',
		margin: '0 auto',
		padding: 0,
		width: 'auto',
		maxWidth: 384,
		maxHeight: 'none',
		overflow: 'hidden',
		// oxlint-disable-next-line glaze-stylex/focus-outline -- focus moves to the first control inside; the box itself is focused only on touch open
		outline: 'none',
		borderRadius: shape.sheet,
		borderWidth: 1,
		borderColor: colors.border,
		backgroundColor: colors.background,
		color: colors.foreground,
		boxShadow: shadows.shadow7,
		willChange: 'transform',
		animationName: {
			default: 'none',
			[ending]: { default: exitBottom, [media.reduced]: backdropOut },
		},
		animationDuration: '0.18s',
		animationTimingFunction: 'cubic-bezier(0.16, 1, 0.3, 1)',
		animationFillMode: 'both',
	},
	bottom: { top: 'auto', bottom: 32 },
	// A fixed box with both insets and auto margins centers at its set height.
	center: { top: 16, bottom: 16, marginBlock: 'auto' },
	centerPanel: {
		animationName: {
			default: 'none',
			[ending]: { default: exitCenter, [media.reduced]: backdropOut },
		},
	},
	ghost: {
		position: 'absolute',
		top: metrics.panelPadding,
		left: metrics.panelPadding,
		right: metrics.panelPadding,
		pointerEvents: 'none',
	},
	inner: { padding: metrics.panelPadding, position: 'relative' },
	header: {
		marginBottom: 16,
		display: 'flex',
		alignItems: 'center',
		justifyContent: 'space-between',
	},
	title: {
		fontSize: size.title,
		lineHeight: '24px',
		fontVariationSettings: font.semibold,
	},
	close: {
		display: 'inline-flex',
		height: 28,
		width: 28,
		alignItems: 'center',
		justifyContent: 'center',
		borderRadius: 9999,
		color: colors.mutedForeground,
		backgroundColor: {
			default: 'transparent',
			':hover': {
				default: null,
				[canHover]: `color-mix(in oklch, ${colors.foreground} 6%, transparent)`,
			},
		},
	},
	rows: { display: 'flex', flexDirection: 'column', gap: 8 },
	row: {
		display: 'flex',
		width: '100%',
		alignItems: 'center',
		gap: 12,
		borderRadius: shape.panel,
		paddingInline: 16,
		paddingBlock: 12,
		fontSize: size.subtitle,
		lineHeight: '20px',
		fontVariationSettings: font.normal,
		backgroundColor: {
			default: `color-mix(in oklch, ${colors.foreground} 4%, transparent)`,
			':hover': {
				default: null,
				[canHover]: `color-mix(in oklch, ${colors.foreground} 8%, transparent)`,
			},
		},
		transform: { default: 'scale(1)', ':active': 'scale(0.97)' },
		transitionProperty: 'background-color, transform',
		transitionDuration: motion.moderateDuration,
	},
	destructive: {
		color: danger.text,
		backgroundColor: {
			default: danger.soft,
			':hover': { default: null, [canHover]: danger.softActive },
		},
	},
	icon: { width: 16, height: 16, flexShrink: 0 },
	bigIcon: { width: 20, height: 20 },
	subheader: {
		marginBottom: 12,
		display: 'flex',
		alignItems: 'start',
		justifyContent: 'space-between',
	},
	heading: {
		fontSize: size.heading,
		lineHeight: '28px',
		fontVariationSettings: font.semibold,
		letterSpacing: '-0.025em',
	},
	description: {
		marginTop: 8,
		fontSize: size.subtitle,
		lineHeight: '20px',
		color: colors.mutedForeground,
	},
	divider: { marginBlock: 16, borderTopWidth: 1, borderColor: colors.border },
	warnings: {
		display: 'flex',
		flexDirection: 'column',
		gap: 10,
		fontSize: size.subtitle,
		lineHeight: '20px',
		color: colors.mutedForeground,
	},
	warning: { display: 'flex', alignItems: 'center', gap: 10 },
	actions: { marginTop: 20, display: 'flex', gap: 8 },
	action: {
		display: 'inline-flex',
		height: 40,
		flex: 1,
		width: '100%',
		alignItems: 'center',
		justifyContent: 'center',
		gap: 8,
		borderRadius: 9999,
		fontSize: size.subtitle,
		fontVariationSettings: font.normal,
		color: colors.foreground,
		backgroundColor: `color-mix(in oklch, ${colors.foreground} 6%, transparent)`,
	},
	primary: {
		backgroundColor: stylex.firstThatWorks(brand.primary, colors.foreground),
		color: stylex.firstThatWorks(brand.primaryForeground, colors.background),
	},
	words: {
		marginTop: 16,
		display: 'grid',
		gridTemplateColumns: 'repeat(3, minmax(0, 1fr))',
		gap: 8,
	},
	word: {
		borderRadius: shape.item,
		borderWidth: 1,
		borderColor: colors.border,
		paddingInline: 8,
		paddingBlock: 6,
		fontSize: size.caption,
		lineHeight: '16px',
	},
	number: { marginRight: 4, color: colors.mutedForeground },
	launch: {
		display: 'inline-flex',
		height: 40,
		alignItems: 'center',
		borderRadius: 9999,
		borderWidth: 1,
		borderColor: {
			default: colors.border,
			':hover': { default: null, [canHover]: colors.border },
		},
		backgroundColor: colors.card,
		paddingInline: 20,
		fontSize: size.subtitle,
		fontVariationSettings: font.normal,
	},
	preview: {
		display: 'flex',
		flexDirection: 'column',
		alignItems: 'center',
		gap: 12,
	},
	hint: {
		fontSize: size.caption,
		lineHeight: '16px',
		color: colors.mutedForeground,
		textAlign: 'center',
	},
	screenReader: {
		position: 'absolute',
		width: 1,
		height: 1,
		padding: 0,
		margin: -1,
		overflow: 'hidden',
		clipPath: 'inset(50%)',
		whiteSpace: 'nowrap',
	},
})
