import { Checkbox } from '@celados/glaze/checkbox'
import { IconChevronRight } from '@celados/glaze/icons'
import { button, buttonStyle } from '@celados/glaze/stylex/button'
import { colors, motion, shape } from '@celados/glaze/tokens.stylex'
import * as stylex from '@stylexjs/stylex'
import {
	createTreeCollection,
	toggleTreeChecked,
	treeCheckedStates,
} from '@ui-sdk/core'
import { createMemo, createSignal, For, Show } from 'solid-js'

import { text } from './shared'

const syncNodes = [
	{ key: 'road', parent: null, label: 'Road trip' },
	{ key: 'road/1', parent: 'road', label: 'Coastline Drive', mb: 9.4 },
	{ key: 'road/2', parent: 'road', label: 'Mile Marker', mb: 7.1 },
	{ key: 'road/3', parent: 'road', label: 'Two-Lane Blacktop', mb: 11.6 },
	{ key: 'focus', parent: null, label: 'Deep focus' },
	{ key: 'focus/1', parent: 'focus', label: 'Grid Lines', mb: 14.3 },
	{ key: 'focus/2', parent: 'focus', label: 'Low Hum', mb: 12.5 },
	{ key: 'focus/3', parent: 'focus', label: 'Afterimage', mb: 10.9 },
]
const syncTree = createTreeCollection(syncNodes)
const syncInfo = new Map(syncNodes.map((node) => [node.key, node]))

const s = stylex.create({
	sync: {
		display: 'flex',
		flexDirection: 'column',
		gap: 8,
		width: '100%',
		minWidth: 0,
	},
	head: {
		display: 'flex',
		alignItems: 'baseline',
		justifyContent: 'space-between',
		paddingInline: 4,
	},
	// Upstream's framed list: the rows sit on a card panel.
	list: {
		display: 'flex',
		flexDirection: 'column',
		gap: 0,
		margin: 0,
		padding: 4,
		listStyle: 'none',
		borderRadius: shape.panel,
		backgroundColor: colors.card,
	},
	row: {
		display: 'grid',
		gridTemplateColumns: '24px minmax(0, 1fr) auto',
		alignItems: 'center',
		gap: 4,
		paddingInlineStart: 'var(--level)',
		paddingInlineEnd: 10,
	},
	caret: { width: 24, height: 24, minWidth: 24 },
	glyph: {
		transitionProperty: 'transform',
		transitionDuration: motion.fastDuration,
		transform: {
			default: null,
			':is([aria-expanded="true"] *)': 'rotate(90deg)',
		},
	},
	check: { minWidth: 0 },
})

/** Mixed when partly checked. */
export default function OfflineSync() {
	const [checked, setChecked] = createSignal(['road/1', 'road/3', 'focus'])
	const [expanded, setExpanded] = createSignal(['road'])
	const state = createMemo(() => treeCheckedStates(syncTree, checked()))
	const total = () =>
		syncNodes.reduce(
			(sum, node) =>
				sum + (node.mb && state()(node.key) === true ? node.mb : 0),
			0,
		)
	const toggleOpen = (key: string) =>
		setExpanded((list) =>
			list.includes(key) ? list.filter((item) => item !== key) : [...list, key],
		)

	return (
		<div {...stylex.props(s.sync)}>
			<div {...stylex.props(s.head)}>
				<span {...stylex.props(text.label)}>Keep offline</span>
				<span {...stylex.props(text.mono)}>{total().toFixed(1)} MB</span>
			</div>
			<ul {...stylex.props(s.list)} aria-label="Playlists to keep offline">
				<For each={syncTree.visible(expanded())}>
					{(key) => {
						const node = syncInfo.get(key)!
						const branch = syncTree.isBranch(key)
						const open = () => expanded().includes(key)
						return (
							<li
								{...stylex.props(s.row)}
								style={{ '--level': `${syncTree.level(key) * 16}px` }}
							>
								<Show when={branch} fallback={<span />}>
									<button
										type="button"
										aria-expanded={open() ? 'true' : 'false'}
										aria-label={`${open() ? 'Collapse' : 'Expand'} ${node.label}`}
										onClick={() => toggleOpen(key)}
										{...button(
											{ variant: 'ghost', iconOnly: true, size: 'compact' },
											s.caret,
										)}
									>
										<IconChevronRight {...buttonStyle().icon(s.glyph)} />
									</button>
								</Show>
								<Checkbox
									label={node.label}
									size="compact"
									checked={state()(key)}
									onCheckedChange={() =>
										setChecked((list) => toggleTreeChecked(syncTree, list, key))
									}
									styles={s.check}
								/>
								<span {...stylex.props(text.mono)}>
									{branch
										? `${syncTree.children(key).length} songs`
										: `${node.mb?.toFixed(1)} MB`}
								</span>
							</li>
						)
					}}
				</For>
			</ul>
		</div>
	)
}
