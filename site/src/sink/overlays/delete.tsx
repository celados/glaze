// Ported from vercel-labs/ui apps/docs/app/sink/tiles/overlays.tsx §3
// `DeleteProject` (@ui-sdk/solid@0.1.0-beta.24, Apache-2.0): an alert dialog
// whose destructive answer stays pending while the delete runs.
import {
	AlertDialog,
	AlertDialogBackdrop,
	AlertDialogClose,
	AlertDialogContent,
	AlertDialogDescription,
	AlertDialogTitle,
	AlertDialogTrigger,
} from '@celados/glaze/alert-dialog'
import {
	IconClock,
	IconRotateCcw,
	IconTrash,
	IconTriangleAlert,
} from '@celados/glaze/icons'
import { button, buttonStyle } from '@celados/glaze/stylex/button'
import {
	colors,
	font,
	shadows,
	shape,
	typography,
} from '@celados/glaze/tokens.stylex'
import { danger } from '@celados/glaze/tokens/status.stylex'
import * as stylex from '@stylexjs/stylex'
import { createSignal, Show } from 'solid-js'

import { wait } from './shared'

const s = stylex.create({
	card: {
		display: 'flex',
		flexDirection: 'column',
		gap: 16,
		boxSizing: 'border-box',
		width: '100%',
		maxWidth: 250,
		padding: 16,
		borderRadius: shape.panel,
		backgroundColor: colors.card,
		boxShadow: shadows.shadow3,
	},
	head: { display: 'flex', alignItems: 'center', gap: 12 },
	icon: {
		display: 'grid',
		placeItems: 'center',
		flex: 'none',
		width: 38,
		height: 38,
		borderRadius: 11,
		backgroundColor: colors.muted,
		color: colors.mutedForeground,
	},
	text: {
		display: 'flex',
		flexDirection: 'column',
		gap: 2,
		minWidth: 0,
		lineHeight: 1.3,
	},
	name: {
		margin: 0,
		fontFamily: font.mono,
		fontSize: 15,
		lineHeight: 1.3,
		color: {
			default: colors.cardForeground,
			':is([data-deleted] *)': colors.mutedForeground,
		},
		textDecorationLine: {
			default: 'none',
			':is([data-deleted] *)': 'line-through',
		},
	},
	meta: {
		margin: 0,
		fontSize: typography.fontSize3,
		color: colors.mutedForeground,
	},
	wide: { width: '100%' },
	alertIcon: {
		display: 'grid',
		placeItems: 'center',
		width: 36,
		height: 36,
		borderRadius: 12,
		backgroundColor: danger.soft,
		color: danger.text,
	},
	actions: { display: 'flex', justifyContent: 'flex-end', gap: 8 },
})

export default function DeleteProject() {
	const [deleted, setDeleted] = createSignal(false)
	let restore: HTMLButtonElement | undefined
	return (
		<div data-deleted={deleted() ? '' : undefined} {...stylex.attrs(s.card)}>
			<div {...stylex.attrs(s.head)}>
				<span {...stylex.attrs(s.icon)}>
					<IconClock aria-hidden="true" size={16} />
				</span>
				<div {...stylex.attrs(s.text)}>
					<p {...stylex.attrs(s.name)}>legacy-cron</p>
					<p {...stylex.attrs(s.meta)}>
						{deleted() ? 'Deleted just now' : 'Last deploy 41 days ago'}
					</p>
				</div>
			</div>
			<AlertDialog
				pendingAnnouncement="Deleting legacy-cron"
				onOpenChange={(open, details) => {
					if (!open && details.reason === 'action') setDeleted(true)
				}}
				onOpenChangeComplete={(open) => {
					if (!open) restore?.focus()
				}}
			>
				<Show
					when={deleted()}
					fallback={
						<AlertDialogTrigger
							render={(props) => (
								<button
									{...props}
									{...button(
										{ variant: 'secondary', leadingIcon: true },
										s.wide,
									)}
								>
									<IconTrash aria-hidden="true" {...buttonStyle().icon()} />
									Delete project
								</button>
							)}
						/>
					}
				>
					<button
						ref={(element) => (restore = element)}
						type="button"
						{...button({ variant: 'secondary', leadingIcon: true }, s.wide)}
						onClick={() => setDeleted(false)}
					>
						<IconRotateCcw aria-hidden="true" {...buttonStyle().icon()} />
						Restore project
					</button>
				</Show>
				<AlertDialogBackdrop />
				<AlertDialogContent>
					<span {...stylex.attrs(s.alertIcon)}>
						<IconTriangleAlert aria-hidden="true" size={16} />
					</span>
					<AlertDialogTitle>Delete legacy-cron?</AlertDialogTitle>
					<AlertDialogDescription>
						Its 12 deployments and both domains go with it. This can’t be
						undone.
					</AlertDialogDescription>
					<div {...stylex.attrs(s.actions)}>
						<AlertDialogClose
							render={(props) => (
								<button {...props} {...button({ variant: 'secondary' })}>
									Cancel
								</button>
							)}
						/>
						<AlertDialogClose
							value="confirm"
							action={() => wait(1100)}
							render={(props, state) => (
								<button
									{...props}
									{...button({ color: 'danger', busyContent: true })}
								>
									{state.pending ? 'Deleting…' : 'Delete project'}
								</button>
							)}
						/>
					</div>
				</AlertDialogContent>
			</AlertDialog>
		</div>
	)
}
