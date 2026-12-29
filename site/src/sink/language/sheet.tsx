import { IconCopy, IconRotateCcw } from '@celados/glaze/icons'
import { button, buttonStyle } from '@celados/glaze/stylex/button'
import {
	brand,
	colors,
	font,
	shape,
	typography,
} from '@celados/glaze/tokens.stylex'
import * as stylex from '@stylexjs/stylex'
import { formatNumber } from '@ui-sdk/core/number'
import { For } from 'solid-js'

import { Hint, Kbd } from './shared'
import {
	SHEET_COLS,
	SHEET_START,
	SheetBoard,
	SheetCell,
	SheetCopy,
	SheetReset,
	SheetRoot,
} from './sheet-plan'

const ROWS = SHEET_START.map((_, row) => row)
const narrow = '@media (max-width: 640px)'
const selected = ':is([data-selected])'
const edgeTop = ':is([data-range-edge~="top"])'
const edgeRight = ':is([data-range-edge~="right"])'
const edgeBottom = ':is([data-range-edge~="bottom"])'
const edgeLeft = ':is([data-range-edge~="left"])'

const s = stylex.create({
	root: {
		display: 'flex',
		flexDirection: { default: 'row', [narrow]: 'column' },
		alignItems: { default: 'center', [narrow]: 'stretch' },
		gap: { default: 20, [narrow]: 10 },
		width: '100%',
	},
	main: {
		display: 'flex',
		flexDirection: 'column',
		flex: { default: 1, [narrow]: 'none' },
		minWidth: 0,
		maxWidth: { default: 390, [narrow]: 'none' },
	},
	grid: {
		display: 'grid',
		gridTemplateColumns: '24px minmax(0, 1.35fr) repeat(3, minmax(0, 1fr))',
	},
	letters: { height: 18, display: { default: 'grid', [narrow]: 'none' } },
	label: {
		display: 'grid',
		placeItems: 'center',
		fontFamily: font.mono,
		fontSize: typography.fontSize2,
		color: colors.mutedForeground,
	},
	num: { backgroundColor: colors.muted },
	board: {
		overflow: 'hidden',
		borderWidth: 1,
		borderStyle: 'solid',
		borderColor: colors.border,
		borderRadius: shape.container,
		backgroundColor: colors.card,
		userSelect: 'none',
	},
	rule: {
		borderTopWidth: 1,
		borderTopStyle: 'solid',
		borderTopColor: colors.border,
	},
	cell: {
		'--et': {
			default: '0 0 transparent',
			[edgeTop]: `inset 0 2px 0 ${brand.accent}`,
		},
		'--er': {
			default: '0 0 transparent',
			[edgeRight]: `inset -2px 0 0 ${brand.accent}`,
		},
		'--eb': {
			default: '0 0 transparent',
			[edgeBottom]: `inset 0 -2px 0 ${brand.accent}`,
		},
		'--el': {
			default: '0 0 transparent',
			[edgeLeft]: `inset 2px 0 0 ${brand.accent}`,
		},
		display: 'flex',
		alignItems: 'center',
		justifyContent: { default: null, ':is([data-number])': 'flex-end' },
		fontVariantNumeric: 'tabular-nums',
		height: { default: 28, [narrow]: 24 },
		minWidth: 0,
		paddingBlock: 0,
		paddingInline: 8,
		borderInlineStartWidth: 1,
		borderInlineStartStyle: 'solid',
		borderInlineStartColor: colors.border,
		fontFamily: font.mono,
		fontSize: { default: typography.fontSize4, [narrow]: typography.fontSize3 },
		whiteSpace: 'nowrap',
		cursor: 'cell',
		backgroundColor: {
			default: null,
			[selected]: `color-mix(in oklch, ${brand.accent} 14%, ${colors.card})`,
		},
		boxShadow: {
			default: null,
			[selected]: 'var(--et), var(--er), var(--eb), var(--el)',
		},
		outlineStyle: 'solid',
		outlineWidth: { default: 0, ':is([data-active])': 2 },
		outlineColor: brand.accent,
		outlineOffset: -2,
	},
	head: {
		backgroundColor: { default: colors.muted, [selected]: null },
		fontFamily: font.sans,
		fontSize: typography.fontSize3,
		fontVariationSettings: font.semibold,
		color: colors.mutedForeground,
	},
	hint: {
		display: { default: 'flex', [narrow]: 'none' },
		justifyContent: 'flex-start',
		marginTop: 10,
	},
	side: {
		display: 'flex',
		flexDirection: { default: 'column', [narrow]: 'row' },
		alignItems: { default: null, [narrow]: 'center' },
		justifyContent: { default: null, [narrow]: 'space-between' },
		gap: 10,
		width: { default: 150, [narrow]: 'auto' },
		flex: 'none',
	},
	ref: {
		margin: 0,
		fontSize: { default: 38, [narrow]: 24 },
		lineHeight: 1,
		letterSpacing: '-0.01em',
	},
	stats: { display: 'flex', gap: { default: 18, [narrow]: 10 }, margin: 0 },
	dt: { fontSize: typography.fontSize2, color: colors.mutedForeground },
	dd: {
		margin: 0,
		fontFamily: font.mono,
		fontSize: 15,
		fontVariantNumeric: 'tabular-nums',
	},
	note: {
		display: { default: null, [narrow]: 'none' },
		minHeight: 32,
		margin: 0,
		fontSize: typography.fontSize3,
		lineHeight: 1.35,
		color: colors.mutedForeground,
	},
	actions: { display: 'flex', gap: 6 },
})

/** Shift + arrows (or a drag) select a block; copy it, or paste rows back in. */
export default function Sheet() {
	return (
		<SheetRoot {...stylex.attrs(s.root)}>
			{(state) => (
				<>
					<div {...stylex.attrs(s.main)}>
						<div aria-hidden="true" {...stylex.attrs(s.grid, s.letters)}>
							<span />
							<For each={SHEET_COLS}>
								{(letter) => <span {...stylex.attrs(s.label)}>{letter}</span>}
							</For>
						</div>
						<SheetBoard aria-label="Trip budget" {...stylex.attrs(s.board)}>
							<For each={ROWS}>
								{(row) => (
									<div role="row" {...stylex.attrs(s.grid, row > 0 && s.rule)}>
										<span aria-hidden="true" {...stylex.attrs(s.label, s.num)}>
											{row + 1}
										</span>
										<For each={SHEET_COLS}>
											{(_, col) => (
												<SheetCell
													id={`lg-cell-${row}-${col()}`}
													row={row}
													col={col()}
													{...stylex.attrs(s.cell, row === 0 && s.head)}
												>
													{(cell) => cell.text}
												</SheetCell>
											)}
										</For>
									</div>
								)}
							</For>
						</SheetBoard>
						<div {...stylex.attrs(s.hint)}>
							<Hint>
								<Kbd>Shift</Kbd>+<Kbd>arrows</Kbd> select, then copy or paste
							</Hint>
						</div>
					</div>
					<aside aria-live="polite" {...stylex.attrs(s.side)}>
						<p {...stylex.attrs(s.ref)}>{state.label}</p>
						<dl {...stylex.attrs(s.stats)}>
							<div>
								<dt {...stylex.attrs(s.dt)}>Sum</dt>
								<dd {...stylex.attrs(s.dd)}>
									{formatNumber(state.sum, 'en-GB')}
								</dd>
							</div>
							<div>
								<dt {...stylex.attrs(s.dt)}>Count</dt>
								<dd {...stylex.attrs(s.dd)}>{state.count}</dd>
							</div>
						</dl>
						<p {...stylex.attrs(s.note)}>
							{state.note || 'Tab-separated, like any sheet'}
						</p>
						<div {...stylex.attrs(s.actions)}>
							<SheetCopy
								{...button({
									variant: 'secondary',
									size: 'compact',
									leadingIcon: true,
								})}
							>
								<IconCopy aria-hidden="true" {...buttonStyle().icon()} />
								Copy all
							</SheetCopy>
							<SheetReset
								aria-label="Reset sheet"
								{...button({
									variant: 'ghost',
									size: 'compact',
									iconOnly: true,
								})}
							>
								<IconRotateCcw aria-hidden="true" {...buttonStyle().icon()} />
							</SheetReset>
						</div>
					</aside>
				</>
			)}
		</SheetRoot>
	)
}
