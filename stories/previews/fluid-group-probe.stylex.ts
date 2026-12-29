import * as stylex from '@stylexjs/stylex'

// The fluid group probe's looks (stories/previews/fluid-group-probe.tsx).
export const fluidGroupProbeStyles = stylex.create({
	list: {
		position: 'relative',
		display: 'flex',
		flexDirection: 'column',
		width: 240,
	},
	row: { position: 'relative', zIndex: 1, padding: 8 },
	// A dynamic look: its value only reaches the element as an inline variable.
	tint: (color: string) => ({ backgroundColor: color }),
	dot: { display: 'inline-block', width: 8, height: 8, borderRadius: 4 },
})
