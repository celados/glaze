import {
	brand,
	colors,
	font,
	motion,
	shape,
	size,
} from '@celados/glaze/tokens.stylex'
import * as stylex from '@stylexjs/stylex'

const canHover = '@media (hover: hover) and (pointer: fine)'
const reduced = '@media (prefers-reduced-motion: reduce)'

export const bloomMenuStyles = stylex.create({
	root: { position: 'relative', display: 'inline-flex' },
	spacer: { height: 44, width: 144 },
	center: {
		pointerEvents: 'none',
		position: 'absolute',
		left: '50%',
		top: '50%',
		zIndex: 30,
		display: 'grid',
		height: 300,
		width: 'min(86vw,420px)',
		transform: 'translate(-50%,-50%)',
		placeItems: 'center',
	},
	shell: {
		pointerEvents: 'auto',
		position: 'relative',
		width: 144,
		height: 44,
		overflow: 'hidden',
		borderWidth: 1,
		borderStyle: 'solid',
		borderColor: colors.border,
		backgroundColor: colors.card,
		borderRadius: shape.panel,
	},
	trigger: {
		position: 'absolute',
		inset: 0,
		display: 'inline-flex',
		width: '100%',
		height: '100%',
		alignItems: 'center',
		justifyContent: 'center',
		fontSize: size.subtitle,
		lineHeight: '20px',
		fontVariationSettings: font.normal,
		color: colors.foreground,
		outline: {
			default: 'none',
			':focus-visible': `2px solid ${brand.focusRing}`,
		},
		outlineOffset: -3,
	},
	label: {
		display: 'inline-flex',
		alignItems: 'center',
		gap: 8,
		whiteSpace: 'nowrap',
	},
	// UI SDK's MenuContent, in the top layer over the shell: the browser's
	// popover box is taken off (the shell draws the border and fill), and the
	// content is clipped to the shell's current box, centered, so it reads as
	// growing inside it. It fades in after the shell starts and out at once.
	panel: {
		boxSizing: 'border-box',
		width: 'calc(min(86vw,420px) - 2px)',
		margin: 0,
		padding: 0,
		borderWidth: 0,
		backgroundColor: 'transparent',
		overflow: 'visible',
		color: colors.foreground,
		fontFamily: font.sans,
		clipPath: `inset(0 calc((100% + 2px - var(--bloom-w) * 1px) / 2) calc(100% + 2px - var(--bloom-h) * 1px) round calc(${shape.panel} - 1px))`,
		opacity: {
			default: 1,
			':is([data-starting-style])': 0,
			':is([data-ending-style])': 0,
		},
		transitionProperty: 'opacity',
		transitionDuration: { default: '0.2s', [reduced]: '0s' },
		transitionDelay: {
			default: '0.12s',
			':is([data-ending-style])': '0s',
			[reduced]: '0s',
		},
		// oxlint-disable-next-line glaze-stylex/focus-outline -- menu content focus container; items change color on :focus-visible
		outline: 'none',
	},
	header: {
		display: 'flex',
		alignItems: 'center',
		justifyContent: 'space-between',
		borderBottomWidth: 1,
		borderBottomStyle: 'solid',
		borderBottomColor: colors.border,
		paddingInline: 16,
		paddingBlock: 12,
	},
	title: {
		fontSize: size.subtitle,
		lineHeight: '20px',
		fontVariationSettings: font.semibold,
		color: colors.mutedForeground,
	},
	close: {
		color: {
			default: colors.mutedForeground,
			':hover': { default: null, [canHover]: colors.foreground },
		},
		transitionProperty: 'color',
		transitionDuration: motion.colorFade,
	},
	icon: { height: 16, width: 16 },
	grid: { display: 'grid', gridTemplateColumns: 'repeat(3,minmax(0,1fr))' },
	item: {
		display: 'flex',
		alignItems: 'center',
		justifyContent: 'center',
		paddingInline: 12,
		paddingBlock: 24,
		color: {
			default: colors.mutedForeground,
			':hover': { default: null, [canHover]: colors.foreground },
			':focus-visible': colors.foreground,
		},
		outline: 'none',
		transitionProperty: 'color',
		transitionDuration: motion.colorFade,
	},
	rightBorder: {
		borderRightWidth: 1,
		borderRightStyle: 'solid',
		borderRightColor: colors.border,
	},
	bottomBorder: {
		borderBottomWidth: 1,
		borderBottomStyle: 'solid',
		borderBottomColor: colors.border,
	},
	itemContent: {
		display: 'flex',
		flexDirection: 'column',
		alignItems: 'center',
		gap: 8,
	},
	itemIcon: { height: 20, width: 20 },
	itemLabel: {
		fontSize: size.subtitle,
		lineHeight: '20px',
		fontVariationSettings: font.normal,
	},
})
