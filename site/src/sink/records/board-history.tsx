// Ported from vercel-labs/ui apps/docs/app/sink/tiles/records.tsx (@ui-sdk/solid@0.1.0-beta.24,
// Apache-2.0): the React shell rewritten on Glaze's SegmentedControl, Switch and
// button look, over UI SDK's agent bridge and history.
import { IconRotateCcw, IconRotateCw, IconSparkles } from '@celados/glaze/icons'
import {
	ScrollArea,
	ScrollAreaContent,
	ScrollAreaScrollbar,
	ScrollAreaViewport,
} from '@celados/glaze/scroll-area'
import {
	SegmentedControl,
	SegmentedControlItem,
} from '@celados/glaze/segmented-control'
import { button, buttonStyle } from '@celados/glaze/stylex/button'
import { kbd } from '@celados/glaze/stylex/kbd'
import { Switch } from '@celados/glaze/switch'
import {
	brand,
	colors,
	font,
	motion,
	shape,
	typography,
} from '@celados/glaze/tokens.stylex'
import { danger, warning } from '@celados/glaze/tokens/status.stylex'
import * as stylex from '@stylexjs/stylex'
import { createAgent } from '@ui-sdk/solid/agent'
import {
	createHistory,
	describeEntry,
	stageChanges,
	type HistoryEntry,
} from '@ui-sdk/solid/history'
import { createSignal, For, onSettled, Show } from 'solid-js'

const columns = ['To do', 'Doing', 'Done'] as const
const priorities = ['Low', 'Medium', 'High'] as const

const otherCards: Record<(typeof columns)[number], string> = {
	'To do': 'Empty states',
	Doing: 'Keyboard map',
	Done: 'Dark mode',
}

const land = stylex.keyframes({ from: { opacity: 0, scale: 0.94 } })

const s = stylex.create({
	root: {
		display: 'flex',
		flexDirection: 'column',
		gap: 12,
		alignSelf: 'stretch',
		width: '100%',
		minWidth: 0,
		minHeight: 0,
	},
	columns: {
		display: 'grid',
		gridTemplateColumns: 'repeat(3, minmax(0, 1fr))',
		gap: 8,
	},
	column: {
		display: 'flex',
		flexDirection: 'column',
		gap: 6,
		minHeight: 112,
		padding: 8,
		borderRadius: shape.container,
		backgroundColor: {
			default: colors.tint,
			':is([data-current])': `color-mix(in oklab, ${colors.cardForeground} 12%, transparent)`,
		},
		transitionProperty: 'background-color',
		transitionDuration: motion.slowDuration,
	},
	columnName: {
		fontSize: typography.fontSize2,
		fontVariationSettings: font.semibold,
		color: colors.mutedForeground,
	},
	card: {
		display: 'flex',
		flexDirection: 'column',
		gap: 4,
		paddingBlock: 8,
		paddingInline: 9,
		borderRadius: shape.item,
		backgroundColor: colors.card,
		boxShadow: `0 0 0 1px ${colors.border}`,
		fontSize: typography.fontSize3,
		fontVariationSettings: font.semibold,
		lineHeight: 1.25,
		animationName: land,
		animationDuration: motion.slowDuration,
		animationTimingFunction: 'ease-out',
	},
	cardQuiet: {
		fontVariationSettings: font.normal,
		color: colors.mutedForeground,
		boxShadow: 'none',
		animationName: 'none',
	},
	cardMeta: { display: 'flex', flexWrap: 'wrap', gap: 4 },
	chip: {
		paddingBlock: 1,
		paddingInline: 6,
		borderRadius: shape.round,
		backgroundColor: colors.tint,
		fontSize: typography.fontSize1,
		color: colors.mutedForeground,
	},
	chipPriority: {
		backgroundColor: {
			default: colors.tint,
			':is([data-priority="High"])': warning.soft,
		},
		color: {
			default: colors.mutedForeground,
			':is([data-priority="High"])': warning.text,
		},
	},
	chipBlocked: { backgroundColor: danger.soft, color: danger.text },
	controls: {
		display: 'flex',
		flexWrap: 'wrap',
		alignItems: 'center',
		columnGap: 12,
		rowGap: 8,
	},
	history: {
		display: 'flex',
		flexDirection: 'column',
		flex: 1,
		minHeight: 0,
		padding: 10,
		borderRadius: shape.container,
		backgroundColor: colors.card,
		boxShadow: `0 0 0 1px ${colors.border}`,
	},
	bar: {
		display: 'flex',
		alignItems: 'center',
		gap: 6,
		paddingBottom: 6,
		paddingInlineStart: 4,
	},
	barTitle: {
		marginInlineEnd: 'auto',
		fontSize: typography.fontSize3,
		fontVariationSettings: font.semibold,
	},
	mirror: { scale: { default: null, ':dir(rtl)': '-1 1' } },
	entries: {
		display: 'flex',
		flexDirection: 'column-reverse',
		justifyContent: 'flex-end',
		margin: 0,
		padding: 0,
		listStyle: 'none',
	},
	// The entries scroll in a ScrollArea.
	entriesFrame: {
		display: 'flex',
		flexDirection: 'column',
		flex: 1,
		minHeight: 0,
	},
	fill: { flexGrow: 1, flexShrink: 1, minHeight: 0, height: 'auto' },

	hint: {
		paddingBlock: 4,
		paddingInline: 6,
		fontSize: typography.fontSize3,
		color: colors.mutedForeground,
	},
	entry: {
		display: 'flex',
		alignItems: 'center',
		gap: 8,
		width: '100%',
		minHeight: 28,
		paddingBlock: 4,
		paddingInline: 6,
		borderWidth: 0,
		borderRadius: shape.item,
		backgroundColor: {
			default: 'transparent',
			':hover': {
				default: null,
				'@media (hover: hover) and (pointer: fine)': colors.hover,
			},
			':is([aria-current])': colors.tint,
		},
		color: {
			default: colors.mutedForeground,
			':is([data-applied])': colors.cardForeground,
		},
		fontVariationSettings: {
			default: font.normal,
			':is([aria-current])': font.semibold,
		},
		fontFamily: font.sans,
		fontSize: typography.fontSize3,
		textAlign: 'start',
		textDecorationLine: {
			default: 'line-through',
			':is([data-applied])': 'none',
		},
		textDecorationColor: colors.border,
		cursor: 'pointer',
		outlineStyle: 'solid',
		outlineWidth: { default: 0, ':focus-visible': 2 },
		outlineColor: brand.focusRing,
		outlineOffset: 1,
	},
	dot: {
		flex: 'none',
		boxSizing: 'border-box',
		width: 7,
		height: 7,
		borderWidth: '1.5px',
		borderStyle: 'solid',
		borderColor: 'currentColor',
		borderRadius: { default: shape.round, ':is([data-agent] *)': 2 },
		backgroundColor: {
			default: 'transparent',
			':is([data-applied] *)': 'currentColor',
		},
		rotate: { default: null, ':is([data-agent] *)': '45deg' },
	},
	suggest: {
		display: 'flex',
		alignItems: 'center',
		gap: 6,
		marginTop: 8,
		paddingBlock: 6,
		paddingInlineStart: 10,
		paddingInlineEnd: 6,
		borderRadius: shape.item,
		backgroundColor: `color-mix(in oklab, ${brand.accent} 10%, transparent)`,
	},
	suggestIcon: { flex: 'none', color: colors.mutedForeground },
	suggestText: {
		flex: 1,
		minWidth: 0,
		overflow: 'hidden',
		fontSize: typography.fontSize3,
		color: colors.mutedForeground,
		textOverflow: 'ellipsis',
		whiteSpace: 'nowrap',
	},
})

/**
 * Every change to the card, from you or the agent, as a sentence: undo with
 * the buttons, ⌘Z / Ctrl+Z, or by picking an entry.
 */
export default function BoardHistory() {
	let root!: HTMLDivElement
	let agent: ReturnType<typeof createAgent> | undefined
	let history: ReturnType<typeof createHistory> | undefined
	const [status, setStatus] = createSignal<string>('Doing')
	const [priority, setPriority] = createSignal<string>('Medium')
	const [blocked, setBlocked] = createSignal(false)
	const [log, setLog] = createSignal<{
		entries: readonly HistoryEntry[]
		position: number
	}>({ entries: [], position: 0 })
	// The server renders the Mac keys; the client corrects them after hydration.
	const [undoKeys, setUndoKeys] = createSignal('⌘Z')
	const [stagedAt, setStagedAt] = createSignal<number>()

	onSettled(() => {
		if (!/Mac|iPhone|iPad/.test(navigator.platform)) setUndoKeys('Ctrl+Z')
		const bridge = createAgent()
		const recorder = createHistory(bridge, { within: () => root })
		agent = bridge
		history = recorder
		const stop = recorder.subscribe(() =>
			setLog({ entries: recorder.entries(), position: recorder.position() }),
		)
		return () => {
			stop()
			recorder.destroy()
		}
	})

	const position = () => log().position
	const seek = (to: number) => void history?.seek(to)
	const isStaged = () => {
		const at = stagedAt()
		return at !== undefined && position() > at
	}

	const suggest = async () => {
		if (!agent) return
		const before = position()
		const { applied } = await stageChanges(agent, [
			{ ref: 'Card status', value: 'Done' },
			{ ref: 'Card priority', value: 'High' },
		])
		if (applied.length) setStagedAt(before)
	}

	const discard = () => {
		const at = stagedAt()
		if (at !== undefined) seek(at)
		setStagedAt(undefined)
	}

	const onKeyDown = (event: KeyboardEvent) => {
		if (
			event.key.toLowerCase() !== 'z' ||
			!(event.metaKey || event.ctrlKey) ||
			event.altKey
		) {
			return
		}
		event.preventDefault()
		seek(event.shiftKey ? position() + 1 : position() - 1)
	}

	return (
		<div ref={root} {...stylex.props(s.root)} onKeyDown={onKeyDown}>
			<div {...stylex.props(s.columns)} aria-hidden="true">
				<For each={columns}>
					{(column) => (
						<div
							{...stylex.props(s.column)}
							data-current={column === status() ? '' : undefined}
						>
							<span {...stylex.props(s.columnName)}>{column}</span>
							<span {...stylex.props(s.card, s.cardQuiet)}>
								{otherCards[column]}
							</span>
							<Show when={column === status()}>
								<span {...stylex.props(s.card)}>
									<span>Offline drafts</span>
									<span {...stylex.props(s.cardMeta)}>
										<span
											{...stylex.props(s.chip, s.chipPriority)}
											data-priority={priority()}
										>
											{priority()}
										</span>
										<Show when={blocked()}>
											<span {...stylex.props(s.chip, s.chipBlocked)}>
												Blocked
											</span>
										</Show>
									</span>
								</span>
							</Show>
						</div>
					)}
				</For>
			</div>

			<div {...stylex.props(s.controls)}>
				<SegmentedControl
					aria-label="Card status"
					size="compact"
					defaultValue="Doing"
					onValueChange={(value) => value && setStatus(value)}
				>
					<For each={columns}>
						{(column) => <SegmentedControlItem value={column} label={column} />}
					</For>
				</SegmentedControl>
				<SegmentedControl
					aria-label="Card priority"
					size="compact"
					defaultValue="Medium"
					onValueChange={(value) => value && setPriority(value)}
				>
					<For each={priorities}>
						{(level) => <SegmentedControlItem value={level} label={level} />}
					</For>
				</SegmentedControl>
				<Switch label="Blocked" size="compact" onCheckedChange={setBlocked} />
			</div>

			<div {...stylex.props(s.history)}>
				<div {...stylex.props(s.bar)}>
					<span {...stylex.props(s.barTitle)}>History</span>
					<kbd {...kbd()}>{undoKeys()}</kbd>
					<button
						type="button"
						{...button({ variant: 'ghost', size: 'compact', iconOnly: true })}
						aria-label="Undo"
						disabled={position() === 0}
						onClick={() => seek(position() - 1)}
					>
						<IconRotateCcw
							{...buttonStyle().icon(s.mirror)}
							aria-hidden="true"
						/>
					</button>
					<button
						type="button"
						{...button({ variant: 'ghost', size: 'compact', iconOnly: true })}
						aria-label="Redo"
						disabled={position() === log().entries.length}
						onClick={() => seek(position() + 1)}
					>
						<IconRotateCw
							{...buttonStyle().icon(s.mirror)}
							aria-hidden="true"
						/>
					</button>
				</div>
				<ScrollArea styles={s.entriesFrame}>
					<ScrollAreaViewport styles={s.fill}>
						<ScrollAreaContent>
							<ol {...stylex.props(s.entries)} aria-label="Changes">
								<Show when={!log().entries.length}>
									<li {...stylex.props(s.hint)}>
										Change the card, then press {undoKeys()}.
									</li>
								</Show>
								<li>
									<button
										type="button"
										{...stylex.props(s.entry)}
										data-applied=""
										aria-current={position() === 0 ? 'step' : undefined}
										onClick={() => seek(0)}
									>
										<span {...stylex.props(s.dot)} />
										Opened the card
									</button>
								</li>
								<For each={log().entries} keyed={(entry) => entry.id}>
									{(entry, index) => (
										<li>
											<button
												type="button"
												{...stylex.props(s.entry)}
												data-applied={index() < position() ? '' : undefined}
												data-agent={entry().source === 'agent' ? '' : undefined}
												aria-current={
													index() + 1 === position() ? 'step' : undefined
												}
												onClick={() => seek(index() + 1)}
											>
												<span {...stylex.props(s.dot)} />
												{describeEntry(entry())}
											</button>
										</li>
									)}
								</For>
							</ol>
						</ScrollAreaContent>
					</ScrollAreaViewport>
					<ScrollAreaScrollbar />
				</ScrollArea>
				<div {...stylex.props(s.suggest)}>
					<IconSparkles
						size={14}
						aria-hidden="true"
						{...stylex.props(s.suggestIcon)}
					/>
					<Show
						when={isStaged()}
						fallback={
							<>
								<span {...stylex.props(s.suggestText)}>
									Looks shipped. Close it out?
								</span>
								<button
									type="button"
									{...button({ variant: 'secondary', size: 'compact' })}
									disabled={status() === 'Done' && priority() === 'High'}
									onClick={() => void suggest()}
								>
									Preview
								</button>
							</>
						}
					>
						<span {...stylex.props(s.suggestText)}>
							Agent moved it to Done.
						</span>
						<button
							type="button"
							{...button({ variant: 'ghost', size: 'compact' })}
							onClick={discard}
						>
							Discard
						</button>
						<button
							type="button"
							{...button({ size: 'compact' })}
							onClick={() => setStagedAt(undefined)}
						>
							Keep
						</button>
					</Show>
				</div>
			</div>
		</div>
	)
}
