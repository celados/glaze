import type { IconComponent } from '@celados/glaze/primitives/icon'

import {
	IconBookOpenText,
	IconChevronRight,
	IconFileHeadphone,
	IconFileImage,
	IconFileText,
	IconFolder,
	IconFolderOpen,
} from '@celados/glaze/icons'
import {
	ScrollArea,
	ScrollAreaContent,
	ScrollAreaScrollbar,
	ScrollAreaViewport,
} from '@celados/glaze/scroll-area'
import { Separator } from '@celados/glaze/separator'
import { treeStyle } from '@celados/glaze/stylex/tree'
import { colors, font, shape, typography } from '@celados/glaze/tokens.stylex'
import { dynamic } from '@solidjs/web'
import * as stylex from '@stylexjs/stylex'
import { treeFromPaths, type TreeItemData } from '@ui-sdk/core'
import {
	Tree,
	TreeGroup,
	TreeItem,
	TreeItemIndicator,
	TreeItemLabel,
	type TreeItemState,
} from '@ui-sdk/solid/tree'
import { createSignal, For, Show } from 'solid-js'

import { text } from './shared'

const filePaths = [
	'Music/Albums/Marsh Radio/01 Reedbed.flac',
	'Music/Albums/Marsh Radio/02 Heron Call.flac',
	'Music/Albums/Marsh Radio/03 Peat Fire.flac',
	'Music/Albums/Marsh Radio/cover.jpg',
	'Music/Albums/Quiet Hours/01 Vespers.flac',
	'Music/Albums/Quiet Hours/02 Night Porter.flac',
	'Music/Playlists/Gym rotation.m3u',
	'Audiobooks/The Iron Atlas/Part 1.m4b',
	'Audiobooks/The Iron Atlas/Part 2.m4b',
	'Books/Winter Botany.epub',
	'Books/Field Guide to Moss.pdf',
	'Podcasts/',
]

const fileItems = treeFromPaths(filePaths)

const fileMeta: Record<string, { kind: string; size: string; extra: string }> =
	{
		'Music/Albums/Marsh Radio/01 Reedbed.flac': {
			kind: 'FLAC audio',
			size: '38.4 MB',
			extra: '4:12 · 24-bit / 96 kHz',
		},
		'Music/Albums/Marsh Radio/02 Heron Call.flac': {
			kind: 'FLAC audio',
			size: '41.9 MB',
			extra: '4:37 · 24-bit / 96 kHz',
		},
		'Music/Albums/Marsh Radio/03 Peat Fire.flac': {
			kind: 'FLAC audio',
			size: '29.2 MB',
			extra: '3:15 · 24-bit / 96 kHz',
		},
		'Music/Albums/Marsh Radio/cover.jpg': {
			kind: 'JPEG image',
			size: '1.2 MB',
			extra: '1400 × 1400',
		},
		'Music/Albums/Quiet Hours/01 Vespers.flac': {
			kind: 'FLAC audio',
			size: '33.0 MB',
			extra: '3:48 · 16-bit / 44.1 kHz',
		},
		'Music/Albums/Quiet Hours/02 Night Porter.flac': {
			kind: 'FLAC audio',
			size: '45.7 MB',
			extra: '5:02 · 16-bit / 44.1 kHz',
		},
		'Music/Playlists/Gym rotation.m3u': {
			kind: 'Playlist',
			size: '2 KB',
			extra: '42 tracks',
		},
		'Audiobooks/The Iron Atlas/Part 1.m4b': {
			kind: 'Audiobook',
			size: '212 MB',
			extra: '6 h 41 min',
		},
		'Audiobooks/The Iron Atlas/Part 2.m4b': {
			kind: 'Audiobook',
			size: '188 MB',
			extra: '5 h 57 min',
		},
		'Books/Winter Botany.epub': {
			kind: 'EPUB book',
			size: '3.8 MB',
			extra: '312 pages',
		},
		'Books/Field Guide to Moss.pdf': {
			kind: 'PDF document',
			size: '18.1 MB',
			extra: '96 pages',
		},
	}

function fileIcon(path: string): IconComponent {
	if (/\.(flac|m4b|mp3)$/.test(path)) return IconFileHeadphone
	if (path.endsWith('.jpg')) return IconFileImage
	if (path.endsWith('.epub')) return IconBookOpenText
	return IconFileText
}

function findItem(
	items: TreeItemData[],
	value: string,
): TreeItemData | undefined {
	for (const item of items) {
		if (item.value === value) return item
		const inside = item.children && findItem(item.children, value)
		if (inside) return inside
	}
}

const s = stylex.create({
	files: {
		display: 'grid',
		gridTemplateColumns: 'minmax(0, 1.2fr) auto minmax(0, 1fr)',
		gridTemplateRows: 'minmax(0, 1fr)',
		gap: 16,
		alignSelf: 'stretch',
		justifySelf: 'stretch',
		minWidth: 0,
		minHeight: 0,
	},
	// The tree scrolls in a ScrollArea, which fades its bottom edge.
	treeFrame: {
		height: '100%',
		minHeight: 0,
		maskImage:
			'linear-gradient(to bottom, black calc(100% - 24px), transparent)',
	},
	tree: { padding: 2 },
	row: { height: 28 },
	icon: {
		flex: 'none',
		width: 14,
		height: 14,
		color: colors.mutedForeground,
	},
	preview: {
		display: 'flex',
		flexDirection: 'column',
		gap: 2,
		minWidth: 0,
		paddingTop: 2,
	},
	previewIcon: {
		display: 'grid',
		placeItems: 'center',
		width: 36,
		height: 36,
		marginBottom: 10,
		borderRadius: shape.container,
		backgroundColor: colors.muted,
		color: colors.mutedForeground,
	},
	name: {
		fontSize: typography.fontSize7,
		lineHeight: 1.15,
		fontVariationSettings: font.semibold,
		overflowWrap: 'anywhere',
	},
	facts: {
		display: 'grid',
		gridTemplateColumns: 'auto minmax(0, 1fr)',
		columnGap: 12,
		rowGap: 4,
		marginTop: 12,
		marginBottom: 0,
		fontSize: typography.fontSize3,
		lineHeight: 1.3,
	},
	dt: { color: colors.mutedForeground },
	dd: {
		margin: 0,
		overflow: 'hidden',
		textOverflow: 'ellipsis',
		whiteSpace: 'nowrap',
	},
	mono: { fontFamily: font.mono },
})

function FileRows(props: { items: TreeItemData[] }) {
	const look = treeStyle()
	return (
		<For each={props.items}>
			{(item) => {
				const Icon = dynamic(() => fileIcon(item.value))
				return (
					<TreeItem value={item.value} label={item.label} {...look.item()}>
						{(state: TreeItemState) => (
							<>
								<TreeItemLabel {...look.row(s.row)}>
									<TreeItemIndicator {...look.indicator()}>
										<IconChevronRight aria-hidden="true" {...look.glyph()} />
									</TreeItemIndicator>
									<Show
										when={item.children}
										fallback={
											<Icon aria-hidden="true" {...stylex.props(s.icon)} />
										}
									>
										<Show
											when={state.expanded}
											fallback={
												<IconFolder
													aria-hidden="true"
													{...stylex.props(s.icon)}
												/>
											}
										>
											<IconFolderOpen
												aria-hidden="true"
												{...stylex.props(s.icon)}
											/>
										</Show>
									</Show>
									<span {...look.text()}>{item.label}</span>
								</TreeItemLabel>
								<Show when={item.children}>
									{(children) => (
										<TreeGroup {...look.group()}>
											<FileRows items={children()} />
										</TreeGroup>
									)}
								</Show>
							</>
						)}
					</TreeItem>
				)
			}}
		</For>
	)
}

/** A file tree built from plain paths. */
export default function MusicFolder() {
	const look = treeStyle()
	const [selected, setSelected] = createSignal<string | null>(
		'Music/Albums/Marsh Radio/02 Heron Call.flac',
	)
	const item = () => {
		const value = selected()
		return value ? findItem(fileItems, value) : undefined
	}
	const meta = () => {
		const value = selected()
		return value ? fileMeta[value] : undefined
	}
	const PreviewIcon = dynamic(() =>
		item()?.children ? IconFolder : fileIcon(selected() ?? ''),
	)
	const folder = () => selected()?.split('/').slice(0, -1).join(' / ')
	return (
		<div {...stylex.props(s.files)}>
			<ScrollArea styles={s.treeFrame}>
				<ScrollAreaViewport>
					<ScrollAreaContent>
						<Tree
							aria-label="Library folders"
							items={fileItems}
							defaultExpanded={[
								'Music',
								'Music/Albums',
								'Music/Albums/Marsh Radio',
							]}
							value={selected()}
							onValueChange={setSelected}
							{...look.root(s.tree)}
						>
							<FileRows items={fileItems} />
						</Tree>
					</ScrollAreaContent>
				</ScrollAreaViewport>
				<ScrollAreaScrollbar />
			</ScrollArea>
			<Separator orientation="vertical" />
			<div {...stylex.props(s.preview)} aria-live="polite">
				<Show
					when={item()}
					fallback={
						<span {...stylex.props(text.sub)}>
							Select a file to see its details.
						</span>
					}
				>
					{(current) => (
						<>
							<span {...stylex.props(s.previewIcon)}>
								<PreviewIcon size={14} aria-hidden="true" />
							</span>
							<span {...stylex.props(s.name)}>{current().label}</span>
							<span {...stylex.props(text.sub)}>{folder() || 'Library'}</span>
							<dl {...stylex.props(s.facts)}>
								<dt {...stylex.props(s.dt)}>Kind</dt>
								<dd {...stylex.props(s.dd)}>{meta()?.kind ?? 'Folder'}</dd>
								<dt {...stylex.props(s.dt)}>Size</dt>
								<dd {...stylex.props(s.dd, s.mono)}>
									{meta()?.size ?? `${current().children?.length ?? 0} items`}
								</dd>
								<Show when={meta()}>
									{(found) => (
										<>
											<dt {...stylex.props(s.dt)}>Details</dt>
											<dd {...stylex.props(s.dd, s.mono)}>{found().extra}</dd>
										</>
									)}
								</Show>
							</dl>
						</>
					)}
				</Show>
			</div>
		</div>
	)
}
