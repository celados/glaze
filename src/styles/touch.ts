import * as stylex from '@stylexjs/stylex'

// Touch targets (WCAG 2.5.8): under a coarse pointer a control reaches 44px
// without changing its layout box. Compose these before the control's own
// styles: `stylex.props(touch.target, s.control)`.
//
// The query is a literal on purpose: an imported `defineConsts` media key
// compiles to a `var(--hash)` placeholder that ranks +3000 and skips StyleX's
// media ordering, so it would outrank any override of these styles.
const coarse = '@media (pointer: coarse)'

export const touch = stylex.create({
	/**
	 * A 44px hit area as an `::after` outside the layout box: only a side shorter
	 * than 44px grows, by half the shortfall each way. The host must be
	 * positioned (`relative`, `absolute`…), and the area must stay clear of
	 * neighbouring controls and of any ancestor that clips overflow.
	 */
	target: {
		'::after': {
			content: { default: null, [coarse]: '""' },
			position: 'absolute',
			inset: 'min(0px, calc((100% - 44px) / 2))',
		},
	},
	/**
	 * A stacked row (menu item, list option) reaches 44px itself: rows next to
	 * each other cannot share an outside hit area.
	 */
	row: { minHeight: { default: null, [coarse]: 44 } },
	/**
	 * An item packed edge to edge in a strip (a tab, a segment) reaches 44px both
	 * ways itself: neighbours with no gap cannot share an outside hit area, and a
	 * scrolling strip would clip one.
	 */
	cell: {
		minWidth: { default: null, [coarse]: 44 },
		minHeight: { default: null, [coarse]: 44 },
	},
})
