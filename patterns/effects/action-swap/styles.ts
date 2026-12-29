import * as stylex from '@stylexjs/stylex'

// beUI action-swap.tsx; button colors are the shared Button variants.
export const actionSwapStyles = stylex.create({
	button: { overflow: 'hidden' },
	md: { paddingInline: 16 },
	lg: { paddingInline: 20, gap: 10 },
	iconButton: { width: 40, height: 40, borderRadius: 9999, padding: 0 },
	iconSize: { width: 16, height: 16 },
	text: {
		position: 'relative',
		marginBlock: '-0.08em',
		display: 'inline-block',
		maxWidth: '100%',
		whiteSpace: 'nowrap',
		paddingBlock: '0.08em',
		verticalAlign: 'bottom',
		clipPath: 'inset(0 -999px)',
	},
	measure: {
		visibility: 'hidden',
		display: 'inline-block',
		whiteSpace: 'nowrap',
	},
	textLayer: {
		position: 'absolute',
		left: 0,
		top: '0.08em',
		display: 'inline-block',
		maxWidth: '100%',
		overflow: 'hidden',
		textOverflow: 'ellipsis',
		whiteSpace: 'nowrap',
		willChange: 'opacity, filter, transform',
	},
	icon: {
		position: 'relative',
		display: 'inline-grid',
		flexShrink: 0,
		placeItems: 'center',
		overflow: 'hidden',
	},
	iconLayer: {
		gridColumnStart: 1,
		gridRowStart: 1,
		display: 'inline-flex',
		alignItems: 'center',
		justifyContent: 'center',
		willChange: 'opacity, filter, transform',
	},
	iconExit: { position: 'absolute', inset: 0 },
})
