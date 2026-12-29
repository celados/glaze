import { colors, font, shape } from '@celados/glaze/tokens.stylex'
import * as stylex from '@stylexjs/stylex'

// The drum is drawn in CSS from UI SDK's `--picker-offset` (each option's
// distance from the center, fractional while the wheel moves): it turns by
// `--wheel-angle` per option and fades out past `--wheel-fade` options.
export const wheelPickerStyles = stylex.create({
	root: {
		position: 'relative',
		overflow: 'hidden',
		borderRadius: shape.panel,
		borderWidth: 1,
		borderStyle: 'solid',
		borderColor: colors.border,
		backgroundColor: colors.card,
		boxShadow: {
			default: 'none',
			':has(:focus-visible)': `0 0 0 2px color-mix(in oklch, ${colors.foreground} 20%, transparent)`,
		},
	},
	// A disabled wheel takes no scroll, drag or press.
	disabled: { opacity: 0.5, pointerEvents: 'none' },
	height: (height: number) => ({ height }),
	band: {
		pointerEvents: 'none',
		position: 'absolute',
		left: 0,
		right: 0,
		top: '50%',
		transform: 'translateY(-50%)',
		borderRadius: shape.small,
		backgroundColor: `color-mix(in oklch, ${colors.foreground} 4%, transparent)`,
	},
	list: {
		position: 'relative',
		boxSizing: 'border-box',
		height: '100%',
		margin: 0,
		overflowY: 'auto',
		overscrollBehavior: 'contain',
		scrollSnapType: 'y mandatory',
		// A wheel is moved by its own gestures and keys: no scrollbar.
		scrollbarWidth: 'none',
		userSelect: 'none',
		WebkitTouchCallout: 'none',
		// oxlint-disable-next-line glaze-stylex/focus-outline -- the frame draws the ring (root :has(:focus-visible))
		outline: 'none',
		maskImage:
			'linear-gradient(to bottom,transparent,#000 22%,#000 78%,transparent)',
		cursor: { default: 'grab', ':active': 'grabbing' },
	},
	padding: (padding: number) => ({
		paddingTop: padding,
		paddingBottom: padding,
	}),
	row: {
		display: 'flex',
		alignItems: 'center',
		justifyContent: 'center',
		scrollSnapAlign: 'center',
		fontVariationSettings: font.normal,
		lineHeight: '24px',
		color: {
			default: colors.mutedForeground,
			':is([data-selected])': colors.foreground,
			':is([data-disabled])': `color-mix(in oklch, ${colors.mutedForeground} 40%, transparent)`,
		},
		transform:
			'perspective(1000px) rotateX(calc(var(--picker-offset, 0) * var(--wheel-angle) * -1))',
		opacity:
			'clamp(0, calc(1 - max(var(--picker-offset, 0), -1 * var(--picker-offset, 0)) / var(--wheel-fade)), 1)',
	},
	rowHeight: (height: number) => ({ height }),
})
