import { IconSearch } from '@celados/glaze/icons'
import {
	ScrollArea,
	ScrollAreaContent,
	ScrollAreaScrollbar,
	ScrollAreaViewport,
} from '@celados/glaze/scroll-area'
import {
	brand,
	colors,
	motion,
	shadows,
	shape,
	typography,
} from '@celados/glaze/tokens.stylex'
import * as stylex from '@stylexjs/stylex'
import { createMemo, For, Show } from 'solid-js'

import {
	EMOJI,
	EMOJI_COLS,
	EmojiParts,
	HIDDEN_EMOJI,
	rankEmoji,
} from './emoji-plan'

const canHover = '@media (hover: hover) and (pointer: fine)'

const s = stylex.create({
	emoji: {
		display: 'flex',
		flexDirection: 'column',
		width: '100%',
		maxWidth: 284,
		height: '100%',
		maxHeight: 176,
		overflow: 'hidden',
		borderRadius: shape.panel,
		backgroundColor: colors.card,
		boxShadow: shadows.shadow4,
	},
	search: {
		display: 'flex',
		flex: 'none',
		alignItems: 'center',
		gap: 8,
		height: 38,
		paddingInline: 12,
		borderBottomWidth: 1,
		borderBottomStyle: 'solid',
		borderBottomColor: colors.border,
		borderStartStartRadius: shape.panel,
		borderStartEndRadius: shape.panel,
		color: colors.mutedForeground,
		outlineWidth: { default: 0, ':has(:focus-visible)': 2 },
		outlineStyle: 'solid',
		outlineColor: brand.focusRing,
		outlineOffset: -2,
	},
	input: {
		flex: 1,
		minWidth: 0,
		height: '100%',
		padding: 0,
		borderWidth: 0,
		backgroundColor: 'transparent',
		color: colors.cardForeground,
		fontSize: typography.fontSize5,
		outline: 'none',
		appearance: 'none',
		'::placeholder': { color: colors.mutedForeground },
		'::-webkit-search-cancel-button': { display: 'none' },
	},
	grid: {
		display: 'flex',
		flex: 1,
		flexDirection: 'column',
		gap: 2,
		paddingBlock: 4,
		paddingInline: 6,
	},
	// The grid scrolls in a ScrollArea.
	gridFrame: {
		display: 'flex',
		flexDirection: 'column',
		flex: 1,
		minHeight: 0,
	},
	fill: { flexGrow: 1, flexShrink: 1, minHeight: 0, height: 'auto' },

	row: {
		display: 'grid',
		gridTemplateColumns: 'repeat(7, minmax(0, 1fr))',
		gap: 2,
	},
	cell: {
		display: 'grid',
		placeItems: 'center',
		justifySelf: 'center',
		width: 31,
		height: 31,
		padding: 0,
		borderWidth: 0,
		borderRadius: shape.button,
		backgroundColor: {
			default: 'transparent',
			':hover': { default: null, [canHover]: colors.muted },
			':focus-visible': colors.muted,
		},
		fontSize: 19,
		lineHeight: 1,
		cursor: 'pointer',
		transform: {
			default: null,
			':active': { default: 'scale(0.88)', [canHover]: 'scale(0.88)' },
		},
		transitionProperty: 'background-color, transform',
		transitionDuration: motion.moderateDuration,
		outlineWidth: { default: 0, ':focus-visible': 2 },
		outlineStyle: 'solid',
		outlineColor: brand.focusRing,
		outlineOffset: -2,
	},
	none: {
		margin: 'auto',
		paddingBlock: 12,
		fontSize: typography.fontSize4,
		color: colors.mutedForeground,
		textAlign: 'center',
	},
	foot: {
		display: 'flex',
		flex: 'none',
		alignItems: 'center',
		gap: 8,
		height: 34,
		paddingInline: 12,
		borderTopWidth: 1,
		borderTopStyle: 'solid',
		borderTopColor: colors.border,
		fontSize: typography.fontSize3,
		lineHeight: 1.3,
	},
	big: { fontSize: 18, lineHeight: 1 },
	name: {
		minWidth: 0,
		overflow: 'hidden',
		textOverflow: 'ellipsis',
		whiteSpace: 'nowrap',
		'::first-letter': { textTransform: 'uppercase' },
	},
	dim: { color: colors.mutedForeground },
})

/** Type to fuzzy-rank, ArrowDown into the grid, arrows move, Enter or a click reacts. */
export default function EmojiPicker() {
	return (
		<EmojiParts.Root {...stylex.props(s.emoji)}>
			{(state) => {
				const results = createMemo(() => rankEmoji(state.query))
				const rows = createMemo(() =>
					Array.from(
						{ length: Math.ceil(results().length / EMOJI_COLS) },
						(_, row) =>
							results().slice(row * EMOJI_COLS, row * EMOJI_COLS + EMOJI_COLS),
					),
				)
				const shown = () =>
					state.preview !== null ? results()[state.preview] : undefined
				const pickedName = () =>
					[...EMOJI, ...HIDDEN_EMOJI].find(
						(entry) => entry[0] === state.picked,
					)?.[1]
				return (
					<>
						<label {...stylex.props(s.search)}>
							<IconSearch size={16} aria-hidden="true" />
							<EmojiParts.Search
								aria-label="Search emoji"
								placeholder="Search emoji"
								{...stylex.props(s.input)}
							/>
						</label>
						<ScrollArea styles={s.gridFrame}>
							<ScrollAreaViewport styles={s.fill}>
								<ScrollAreaContent>
									<EmojiParts.Grid aria-label="Emoji" {...stylex.props(s.grid)}>
										<For each={rows()} keyed={false}>
											{(row, r) => (
												<div role="row" {...stylex.props(s.row)}>
													<For each={row()} keyed={false}>
														{(entry, c) => (
															<EmojiParts.Cell
																id={`st-emoji-${r}-${c}`}
																row={r}
																col={c}
																aria-label={entry()[1]}
																{...stylex.props(s.cell)}
															>
																{entry()[0]}
															</EmojiParts.Cell>
														)}
													</For>
												</div>
											)}
										</For>
										<Show when={results().length === 0}>
											<p {...stylex.props(s.none)}>
												No emoji for “{state.query}”
											</p>
										</Show>
									</EmojiParts.Grid>
								</ScrollAreaContent>
							</ScrollAreaViewport>
							<ScrollAreaScrollbar />
						</ScrollArea>
						<div {...stylex.props(s.foot)} aria-live="off">
							<Show
								when={shown()}
								fallback={
									<Show when={state.picked}>
										<span {...stylex.props(s.big)}>{state.picked}</span>
										<span {...stylex.props(s.name)}>
											<span {...stylex.props(s.dim)}>Reacted with</span>{' '}
											{pickedName()}
										</span>
									</Show>
								}
							>
								{(entry) => (
									<>
										<span {...stylex.props(s.big)}>{entry()[0]}</span>
										<span {...stylex.props(s.name)}>{entry()[1]}</span>
									</>
								)}
							</Show>
						</div>
					</>
				)
			}}
		</EmojiParts.Root>
	)
}
