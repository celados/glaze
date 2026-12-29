import { colors, font, motion, size } from '@celados/glaze/tokens.stylex'
import {
	danger,
	info,
	success,
	warning,
} from '@celados/glaze/tokens/status.stylex'
import * as stylex from '@stylexjs/stylex'
// beUI components/motion/animated-badge.tsx; MIT.
export const badgeStyles = stylex.create({
	root: {
		position: 'relative',
		boxSizing: 'border-box',
		display: 'inline-flex',
		flexShrink: 0,
		alignItems: 'center',
		overflow: 'hidden',
		whiteSpace: 'nowrap',
		borderRadius: '9999px',
		borderWidth: 1,
		borderStyle: 'solid',
		fontVariationSettings: font.normal,
		fontVariantNumeric: 'tabular-nums',
		transitionProperty: 'color, background-color, border-color',
		transitionDuration: motion.slowDuration,
	},
	neutral: {
		borderColor: colors.border,
		backgroundColor: colors.card,
		color: colors.mutedForeground,
	},
	info: {
		borderColor: info.border,
		backgroundColor: info.soft,
		color: info.text,
	},
	loading: {
		borderColor: `color-mix(in srgb, ${colors.foreground} 30%, transparent)`,
		backgroundColor: `color-mix(in srgb, ${colors.foreground} 10%, transparent)`,
		color: colors.foreground,
	},
	success: {
		borderColor: success.border,
		backgroundColor: success.soft,
		color: success.text,
	},
	warning: {
		borderColor: warning.border,
		backgroundColor: warning.soft,
		color: warning.text,
	},
	danger: {
		borderColor: danger.border,
		backgroundColor: danger.soft,
		color: danger.text,
	},
	sm: { height: 24, gap: 6, paddingInline: 8, fontSize: size.footnote },
	md: {
		height: 32,
		gap: 8,
		paddingInline: 12,
		fontSize: size.caption,
		lineHeight: '16px',
	},
	iconSm: { width: 12, height: 12 },
	iconMd: { width: 14, height: 14 },
	part: {
		position: 'relative',
		zIndex: 10,
		display: 'inline-flex',
		alignItems: 'center',
		justifyContent: 'center',
		overflow: 'hidden',
	},
	icon: { display: 'inline-flex', willChange: 'transform' },
	label: { display: 'inline-block', willChange: 'transform' },
	exit: { position: 'absolute', inset: 0, pointerEvents: 'none' },
	pulse: {
		position: 'absolute',
		inset: 0,
		borderRadius: '9999px',
		backgroundColor: 'currentColor',
		opacity: 0.1,
		pointerEvents: 'none',
	},
})
