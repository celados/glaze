import { colors, font, size } from '@celados/glaze/tokens.stylex'
import * as stylex from '@stylexjs/stylex'

const settle = stylex.keyframes({
	from: { opacity: 0, transform: 'scale(0.96)' },
	to: { opacity: 1, transform: 'scale(1)' },
})

// Styles for Confirmation (confirmation.tsx): FF's registry/default/confirmation,
// a Banner whose buttons give way to the answer in the same slot.
export const confirmationStyles = stylex.create({
	// As tall as the compact buttons it replaces (28px), so the banner does not
	// change height when the answer lands.
	result: {
		display: 'flex',
		alignItems: 'center',
		gap: 6,
		height: 28,
		color: colors.foreground,
		fontSize: size.text,
		fontVariationSettings: font.normal,
		animationName: {
			default: settle,
			'@media (prefers-reduced-motion: reduce)': 'none',
		},
		animationDuration: '160ms',
		animationTimingFunction: 'ease-out',
		animationFillMode: 'both',
	},
	// The answer for screen readers, out of the banner's flow.
	srOnly: {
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
})
