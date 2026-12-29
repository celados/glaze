import * as stylex from '@stylexjs/stylex'

// The column count of one card group, set inline per instance (a dynamic
// style) and read by the grid template.
export const cardVars = stylex.defineVars({
	columns: '1',
	/** The primary action's fill: `brand.primary`, else the ink. */
	primary: 'transparent',
})
