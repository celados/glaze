// Ported from vercel-labs/ui apps/docs/app/sink/tiles/overlays.tsx §16 (@ui-sdk/solid@0.1.0-beta.24,
// Apache-2.0): archived notices stack up as toasts with an Undo action.
import type { IconComponent } from '@celados/glaze/primitives/icon'

import {
	IconArchive,
	IconBell,
	IconFileText,
	IconGitPullRequest,
	IconRocket,
} from '@celados/glaze/icons'
import { button } from '@celados/glaze/stylex/button'
import { surface } from '@celados/glaze/stylex/surface'
import { createToaster, ToastRegion } from '@celados/glaze/toast'
import { colors, font, shape, typography } from '@celados/glaze/tokens.stylex'
import { dynamic } from '@solidjs/web'
import * as stylex from '@stylexjs/stylex'
import { createSignal, For, onCleanup, Show } from 'solid-js'

type Notice = { id: string; icon: IconComponent; title: string }

const inboxSeed: Notice[] = [
	{
		id: 'approve',
		icon: IconGitPullRequest,
		title: 'Noor Haddad approved pr\u2011312',
	},
	{
		id: 'invoice',
		icon: IconFileText,
		title: 'Invoice INV\u20112041 is due Friday',
	},
	{
		id: 'staging',
		icon: IconRocket,
		title: 'Staging deploy finished in 52s',
	},
]

const s = stylex.create({
	inbox: { width: '100%', maxWidth: 256 },
	head: {
		display: 'flex',
		alignItems: 'center',
		gap: 6,
		margin: 0,
		marginBottom: 8,
		paddingInline: 4,
		fontSize: typography.fontSize4,
		fontVariationSettings: font.semibold,
		color: colors.mutedForeground,
	},
	count: {
		display: 'inline-grid',
		placeItems: 'center',
		boxSizing: 'border-box',
		minWidth: 18,
		height: 18,
		paddingInline: 5,
		borderRadius: shape.round,
		backgroundColor: colors.cardForeground,
		color: colors.card,
		fontSize: typography.fontSize2,
		fontVariationSettings: font.semibold,
		lineHeight: 1,
	},
	list: {
		margin: 0,
		paddingBlock: 2,
		paddingInline: 4,
		listStyle: 'none',
		borderRadius: shape.panel,
	},
	row: {
		display: 'flex',
		alignItems: 'center',
		gap: 10,
		minHeight: 44,
		paddingBlock: 4,
		paddingInline: '8px 2px',
	},
	ruled: {
		borderTopWidth: 1,
		borderTopStyle: 'solid',
		borderTopColor: colors.border,
	},
	icon: {
		flex: 'none',
		width: 14,
		height: 14,
		color: colors.mutedForeground,
	},
	title: {
		flex: 1,
		minWidth: 0,
		fontSize: typography.fontSize4,
		lineHeight: 1.35,
		textWrap: 'balance',
	},
	archive: { flex: 'none' },
	zero: {
		display: 'grid',
		justifyItems: 'center',
		gap: 12,
		paddingBlock: 28,
		paddingInline: 16,
		borderRadius: shape.panel,
	},
	zeroTitle: {
		margin: 0,
		fontSize: typography.fontSize7,
		fontVariationSettings: font.semibold,
		lineHeight: 1.1,
	},
	zeroNote: {
		margin: 0,
		marginTop: -6,
		fontFamily: font.mono,
		fontSize: typography.fontSize2,
		color: colors.mutedForeground,
	},
})

/** Archive a notice; its toast offers Undo, and three stack up before the oldest leaves. */
export default function Inbox() {
	const toaster = createToaster({ duration: 6000 })
	onCleanup(() => toaster.dismiss())
	const [items, setItems] = createSignal(inboxSeed)

	function restore(id: string) {
		setItems((list) =>
			inboxSeed.filter(
				(item) => item.id === id || list.some((i) => i.id === item.id),
			),
		)
	}

	function archive(item: Notice) {
		setItems((list) => list.filter((i) => i.id !== item.id))
		toaster('Archived', {
			id: item.id,
			description: item.title,
			action: {
				label: 'Undo',
				onAction: () => restore(item.id),
				dismiss: true,
			},
		})
	}

	return (
		<div {...stylex.attrs(s.inbox)}>
			<p {...stylex.attrs(s.head)}>
				<IconBell aria-hidden="true" {...stylex.attrs(s.icon)} />
				Inbox
				<span {...stylex.attrs(s.count)}>{items().length}</span>
			</p>
			<Show
				when={items().length}
				fallback={
					<div {...surface({ level: 2 }, s.zero)}>
						<p {...stylex.attrs(s.zeroTitle)}>All caught up</p>
						<p {...stylex.attrs(s.zeroNote)}>Zero inbox, zero config ▲</p>
						<button
							type="button"
							{...button({ variant: 'secondary' })}
							onClick={() => setItems(inboxSeed)}
						>
							Bring them back
						</button>
					</div>
				}
			>
				<ul {...surface({ level: 2 }, s.list)}>
					<For each={items()}>
						{(item, index) => {
							const Icon = dynamic(() => item.icon)
							return (
								<li {...stylex.attrs(s.row, index() > 0 && s.ruled)}>
									<Icon aria-hidden="true" {...stylex.attrs(s.icon)} />
									<span {...stylex.attrs(s.title)}>{item.title}</span>
									<button
										type="button"
										aria-label={`Archive: ${item.title}`}
										{...button(
											{ variant: 'ghost', size: 'compact', iconOnly: true },
											s.archive,
										)}
										onClick={() => archive(item)}
									>
										<IconArchive aria-hidden="true" />
									</button>
								</li>
							)
						}}
					</For>
				</ul>
			</Show>
			<ToastRegion toaster={toaster} maxVisible={3} closeLabel="Dismiss" />
		</div>
	)
}
