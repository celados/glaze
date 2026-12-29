import * as stylex from '@stylexjs/stylex'

import { colors, font, size } from './tokens.stylex'

// Fluid Functionalism Table (registry/default/table.tsx): a plain HTML table
// with one fluid hover highlight behind it. On the lit row the borders around it
// fade out and its text lifts from muted to foreground, so the highlight reads
// as one clean pill instead of a band crossed by rules.
const tailwindEase = 'cubic-bezier(0.4, 0, 0.2, 1)'

/** Per-row state the cells read: the lit row lifts its text to foreground. */
export const rowVars = stylex.defineVars({
	cellColor: colors.mutedForeground,
})

export const tableStyles = stylex.create({
	// The positioned wrapper: the highlight sits in it, behind the table.
	wrapper: { position: 'relative' },
	// The body role on the table: FF sets size + leading on it.
	table: {
		width: '100%',
		borderCollapse: 'collapse',
		fontFamily: font.sans,
		lineHeight: size.bodyLine,
		fontSize: size.text,
		color: colors.foreground,
		textIndent: 0,
	},
	highlight: {
		pointerEvents: 'none',
		position: 'absolute',
		left: 0,
		top: 0,
		backgroundColor: colors.hover,
	},
	// Each row draws only its bottom border, so the lit row's top edge is the
	// border of the row above it; hiding both leaves the highlight with no rule
	// along or through it. The 80ms fade keeps borders from popping as it moves.
	row: {
		position: 'relative',
		zIndex: 10,
		borderBottomStyle: 'solid',
		borderBottomWidth: 1,
		borderBottomColor: `color-mix(in oklab, ${colors.accent} 40%, transparent)`,
		transitionProperty: 'border-color',
		transitionDuration: '80ms',
		transitionTimingFunction: tailwindEase,
	},
	rowBorderHidden: { borderBottomColor: 'transparent' },
	// Weight goes through the variable font's axis with the same values every
	// component uses: semibold header, normal body.
	rowHeader: { fontVariationSettings: font.semibold },
	rowBody: { fontVariationSettings: font.normal },
	rowLit: { [rowVars.cellColor]: colors.foreground },
	// py + line box lands the row on the ladder (36px / 28px).
	head: {
		textAlign: 'left',
		color: colors.foreground,
		paddingInline: size.px,
		paddingBlock: size.cellPy,
	},
	cell: {
		color: rowVars.cellColor,
		paddingInline: size.px,
		paddingBlock: size.cellPy,
		transitionProperty:
			'color, background-color, border-color, outline-color, text-decoration-color, fill, stroke',
		transitionDuration: '80ms',
		transitionTimingFunction: tailwindEase,
	},
	// TableEmpty: the message that stands in for the body rows. It holds `rows`
	// body rows of height (one line box plus the cells' padding), so filling the
	// table doesn't shift what sits under it.
	emptyCell: { padding: 0 },
	emptyMessage: {
		boxSizing: 'border-box',
		display: 'flex',
		flexDirection: 'column',
		alignItems: 'center',
		justifyContent: 'center',
		gap: 4,
		paddingInline: 12,
		paddingBlock: 16,
		textAlign: 'center',
		minHeight: `calc(var(--table-empty-rows) * (1lh + 2 * ${size.cellPy}))`,
	},
	emptyRows: (rows: number) => ({ '--table-empty-rows': rows }),
	emptyTitle: {
		color: colors.foreground,
		fontVariationSettings: font.semibold,
	},
	emptyDescription: { color: colors.mutedForeground },
	emptyAction: { marginTop: 8 },
})
