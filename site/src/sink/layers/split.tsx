import type { IconComponent } from '@celados/glaze/primitives/icon'

import {
	IconInbox,
	IconMail,
	IconRotateCcw,
	IconSend,
	IconStar,
} from '@celados/glaze/icons'
import {
	createResizableController,
	Resizable,
	ResizableHandle,
	ResizablePanel,
	resizableStorageKey,
} from '@celados/glaze/resizable'
import { button } from '@celados/glaze/stylex/button'
import { colors, font, shape, typography } from '@celados/glaze/tokens.stylex'
import { dynamic } from '@solidjs/web'
import * as stylex from '@stylexjs/stylex'
import { createSignal, For, onSettled, Show } from 'solid-js'

const splitId = 'sink-layers-mail'
const splitDefault = [38, 62]

/** The saved folder width, from Resizable's own `autoSaveId` entry. Browser only. */
const readSavedWidth = () => {
	try {
		const saved = JSON.parse(
			localStorage.getItem(resizableStorageKey(splitId)) ?? '{}',
		) as Record<string, number[]>
		return Object.values(saved)[0]?.[0]
	} catch {
		return undefined
	}
}

const folders: { label: string; icon: IconComponent; count: number }[] = [
	{ label: 'Inbox', icon: IconInbox, count: 12 },
	{ label: 'Starred', icon: IconStar, count: 3 },
	{ label: 'Sent', icon: IconSend, count: 0 },
]

const s = stylex.create({
	split: {
		display: 'flex',
		flexDirection: 'column',
		gap: 10,
		alignSelf: 'stretch',
		justifySelf: 'stretch',
		minHeight: 0,
	},
	group: {
		flex: 1,
		minHeight: 0,
		overflow: 'hidden',
		borderWidth: 1,
		borderStyle: 'solid',
		borderColor: colors.border,
		borderRadius: shape.container,
		backgroundColor: colors.card,
	},
	pane: {
		display: 'flex',
		flexDirection: 'column',
		gap: 6,
		minWidth: 0,
		boxSizing: 'border-box',
		padding: 10,
		overflow: 'hidden',
	},
	folders: {
		gap: 2,
		paddingBlock: 8,
		paddingInline: 6,
		backgroundColor: colors.muted,
	},
	folder: {
		display: 'flex',
		alignItems: 'center',
		gap: 7,
		flex: 'none',
		height: 28,
		paddingInline: 8,
		borderRadius: shape.small,
		color: colors.mutedForeground,
		fontSize: typography.fontSize4,
		fontVariationSettings: font.semibold,
		whiteSpace: 'nowrap',
	},
	current: {
		backgroundColor: colors.card,
		color: colors.cardForeground,
		boxShadow: `0 0 0 1px ${colors.border}`,
	},
	folderIcon: { flex: 'none' },
	folderLabel: {
		minWidth: 0,
		overflow: 'hidden',
		textOverflow: 'ellipsis',
	},
	count: {
		marginInlineStart: 'auto',
		fontFamily: font.mono,
		fontSize: typography.fontSize2,
		color: colors.mutedForeground,
	},
	from: {
		display: 'flex',
		alignItems: 'center',
		gap: 6,
		fontSize: typography.fontSize3,
		color: colors.mutedForeground,
		whiteSpace: 'nowrap',
	},
	fromIcon: { flex: 'none' },
	subject: {
		fontSize: typography.fontSize5,
		fontVariationSettings: font.semibold,
		whiteSpace: 'nowrap',
		overflow: 'hidden',
		textOverflow: 'ellipsis',
	},
	line: {
		flex: 'none',
		height: 7,
		borderRadius: shape.round,
		backgroundColor: colors.muted,
	},
	short: { width: '60%' },
	foot: {
		display: 'flex',
		alignItems: 'center',
		justifyContent: 'space-between',
		gap: 8,
	},
	saved: {
		fontFamily: font.mono,
		fontSize: typography.fontSize3,
		color: colors.mutedForeground,
	},
})

/** A mail split whose folder width Resizable saves (`autoSaveId`) and restores after a reload. */
export default function Split() {
	const controller = createResizableController()
	// Server and first client render agree on the default; the saved width arrives after mount.
	const [savedWidth, setSavedWidth] = createSignal<number>()
	onSettled(() => {
		setSavedWidth(readSavedWidth())
	})

	function reset() {
		controller.setLayout(splitDefault)
		localStorage.removeItem(resizableStorageKey(splitId))
		setSavedWidth(undefined)
	}

	return (
		<div {...stylex.attrs(s.split)}>
			<Resizable
				styles={s.group}
				autoSaveId={splitId}
				controller={controller}
				onLayoutCommit={() => setSavedWidth(readSavedWidth())}
			>
				<ResizablePanel
					id="ly-folders"
					defaultSize={splitDefault[0]}
					minSize={24}
					maxSize={64}
					styles={[s.pane, s.folders]}
				>
					<For each={folders}>
						{(folder, index) => {
							const Icon = dynamic(() => folder.icon)
							return (
								<span {...stylex.attrs(s.folder, index() === 0 && s.current)}>
									<Icon
										size={14}
										aria-hidden="true"
										{...stylex.attrs(s.folderIcon)}
									/>
									<span {...stylex.attrs(s.folderLabel)}>{folder.label}</span>
									<Show when={folder.count > 0}>
										<span {...stylex.attrs(s.count)}>{folder.count}</span>
									</Show>
								</span>
							)
						}}
					</For>
				</ResizablePanel>
				<ResizableHandle aria-label="Resize folders" />
				<ResizablePanel id="ly-message" styles={s.pane}>
					<span {...stylex.attrs(s.from)}>
						<IconMail
							size={14}
							aria-hidden="true"
							{...stylex.attrs(s.fromIcon)}
						/>
						Ines Moreau
					</span>
					<span {...stylex.attrs(s.subject)}>Friday review moved</span>
					<span {...stylex.attrs(s.line)} />
					<span {...stylex.attrs(s.line)} />
					<span {...stylex.attrs(s.line, s.short)} />
				</ResizablePanel>
			</Resizable>
			<div {...stylex.attrs(s.foot)}>
				<span {...stylex.attrs(s.saved)} aria-live="polite">
					{savedWidth() === undefined
						? 'Default layout'
						: `Saved at ${Math.round(savedWidth()!)}%`}
				</span>
				<button
					type="button"
					{...button({
						variant: 'secondary',
						size: 'compact',
						leadingIcon: true,
					})}
					disabled={savedWidth() === undefined}
					onClick={reset}
				>
					<IconRotateCcw size={13} aria-hidden="true" />
					Reset
				</button>
			</div>
		</div>
	)
}
