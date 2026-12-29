import { IconChevronRight } from '@celados/glaze/icons'
import { treeStyle } from '@celados/glaze/stylex/tree'
import { colors, font, typography } from '@celados/glaze/tokens.stylex'
import * as stylex from '@stylexjs/stylex'
import { visibleTreeRows, type TreeItemData } from '@ui-sdk/core'
import {
	Tree,
	TreeItem,
	TreeItemIndicator,
	TreeItemLabel,
} from '@ui-sdk/solid/tree'
import { createMemo, createSignal, For, Show } from 'solid-js'

import { text } from './shared'

const contents: TreeItemData[] = [
	{
		value: 'part-1',
		label: 'Coast',
		children: [
			{ value: 'ch-1', label: 'The Survey Ship' },
			{ value: 'ch-2', label: 'Soundings' },
			{ value: 'ch-3', label: 'A Map of Fog' },
		],
	},
	{
		value: 'part-2',
		label: 'Interior',
		children: [
			{ value: 'ch-4', label: 'Salt Roads' },
			{ value: 'ch-5', label: 'The Borderless Room' },
		],
	},
	{
		value: 'part-3',
		label: 'Return',
		children: [
			{ value: 'ch-6', label: 'Homecoming Charts' },
			{ value: 'ch-7', label: 'Legend and Scale' },
		],
	},
]
const contentPages: Record<string, number> = {
	'part-1': 1,
	'ch-1': 3,
	'ch-2': 27,
	'ch-3': 52,
	'part-2': 81,
	'ch-4': 83,
	'ch-5': 118,
	'part-3': 151,
	'ch-6': 153,
	'ch-7': 189,
}
const partNames: Record<string, string> = {
	'part-1': 'Part one',
	'part-2': 'Part two',
	'part-3': 'Part three',
}

const s = stylex.create({
	toc: {
		display: 'flex',
		flexDirection: 'column',
		gap: 12,
		alignSelf: 'stretch',
		width: '100%',
		maxWidth: 270,
		minHeight: 0,
		marginInline: 'auto',
	},
	head: {
		display: 'flex',
		flexDirection: 'column',
		gap: 2,
		paddingInline: 8,
	},
	title: {
		fontSize: typography.fontSize6,
		lineHeight: 1.2,
		fontVariationSettings: font.semibold,
	},
	tree: {
		flex: 1,
		minHeight: 0,
		overflowY: 'auto',
		scrollbarWidth: 'none',
		maskImage:
			'linear-gradient(to bottom, black calc(100% - 24px), transparent)',
	},
	row: { height: 28 },
	part: { color: colors.mutedForeground },
	num: {
		flex: 'none',
		width: 16,
		fontFamily: font.mono,
		fontSize: typography.fontSize2,
		lineHeight: 1,
		color: colors.mutedForeground,
		textAlign: 'end',
	},
	page: {
		marginInlineStart: 'auto',
		fontFamily: font.mono,
		fontSize: typography.fontSize2,
		lineHeight: 1,
		fontVariantNumeric: 'tabular-nums',
		color: colors.mutedForeground,
	},
})

/** Nested chapters rendered as flat rows. */
export default function BookContents() {
	const look = treeStyle()
	const [expanded, setExpanded] = createSignal(['part-1'])
	const rows = createMemo(() => visibleTreeRows(contents, expanded()))
	return (
		<div {...stylex.attrs(s.toc)}>
			<div {...stylex.attrs(s.head)}>
				<span {...stylex.attrs(s.title)}>The Cartographer’s Daughter</span>
				<span {...stylex.attrs(text.sub)}>Ines Varga · 204 pages</span>
			</div>
			<Tree
				aria-label="Contents"
				items={contents}
				expanded={expanded()}
				onExpandedChange={setExpanded}
				defaultValue="ch-2"
				expandOnPress
				{...look.root(s.tree)}
			>
				<For each={rows()} keyed={(row) => row.item.value}>
					{(row) => (
						<TreeItem
							value={row().item.value}
							branch={!!row().item.children}
							{...look.item()}
						>
							<TreeItemLabel {...look.row(s.row)}>
								<Show
									when={row().item.children}
									fallback={
										<span {...stylex.attrs(s.num)}>
											{row().item.value.slice(3)}
										</span>
									}
								>
									<TreeItemIndicator {...look.indicator()}>
										<IconChevronRight aria-hidden="true" {...look.glyph()} />
									</TreeItemIndicator>
								</Show>
								<span {...look.text()}>
									<Show when={row().item.children} fallback={row().item.label}>
										<span {...stylex.attrs(s.part)}>
											{partNames[row().item.value]}
										</span>{' '}
										{row().item.label}
									</Show>
								</span>
								<span {...stylex.attrs(s.page)}>
									{contentPages[row().item.value]}
								</span>
							</TreeItemLabel>
						</TreeItem>
					)}
				</For>
			</Tree>
		</div>
	)
}
