// Ported from vercel-labs/ui apps/docs/app/sink/tiles/overlays.tsx §4 `Tokens`
// (@ui-sdk/solid@0.1.0-beta.24, Apache-2.0): one `createConfirm()` answers the
// revoke button of every row.
import {
	AlertDialog,
	AlertDialogBackdrop,
	AlertDialogClose,
	AlertDialogContent,
	AlertDialogDescription,
	AlertDialogTitle,
	createConfirm,
} from '@celados/glaze/alert-dialog'
import { IconLock } from '@celados/glaze/icons'
import { button } from '@celados/glaze/stylex/button'
import {
	colors,
	font,
	shadows,
	shape,
	typography,
} from '@celados/glaze/tokens.stylex'
import { danger } from '@celados/glaze/tokens/status.stylex'
import * as stylex from '@stylexjs/stylex'
import { createSignal, flush, For, Show } from 'solid-js'

type Token = { name: string; id: string }

const tokenSeed: Token[] = [
	{ name: 'ci-runner', id: 'sk_live_…4f2a' },
	{ name: 'grafana-sync', id: 'sk_live_…91cd' },
	{ name: 'local-dev', id: 'sk_test_…07be' },
]

const s = stylex.create({
	root: { width: '100%', maxWidth: 260 },
	head: {
		display: 'flex',
		alignItems: 'center',
		gap: 6,
		marginBlock: '0 8px',
		marginInline: 0,
		fontSize: typography.fontSize3,
		fontVariationSettings: font.semibold,
		color: colors.mutedForeground,
	},
	list: {
		margin: 0,
		paddingBlock: 2,
		paddingInline: 4,
		listStyle: 'none',
		borderRadius: shape.panel,
		backgroundColor: colors.card,
		boxShadow: shadows.shadow2,
	},
	row: {
		display: 'flex',
		alignItems: 'center',
		gap: 12,
		paddingBlock: 7,
		paddingInline: '10px 4px',
	},
	ruled: {
		borderTopWidth: 1,
		borderTopStyle: 'solid',
		borderTopColor: colors.border,
	},
	text: {
		display: 'flex',
		flexDirection: 'column',
		gap: 1,
		minWidth: 0,
		lineHeight: 1.3,
	},
	name: {
		fontFamily: font.mono,
		fontSize: typography.fontSize4,
		color: colors.cardForeground,
	},
	id: {
		fontFamily: font.mono,
		fontSize: typography.fontSize2,
		color: colors.mutedForeground,
	},
	revoke: { marginInlineStart: 'auto' },
	empty: {
		display: 'grid',
		justifyItems: 'center',
		gap: 12,
		paddingBlock: 26,
		paddingInline: 16,
		borderRadius: shape.panel,
		backgroundColor: colors.card,
		boxShadow: shadows.shadow2,
	},
	emptyText: {
		margin: 0,
		fontSize: typography.fontSize7,
		lineHeight: 1.1,
		color: colors.cardForeground,
	},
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

export default function Tokens() {
	const confirm = createConfirm<{ name: string }>()
	const [tokens, setTokens] = createSignal(tokenSeed)
	let reset: HTMLButtonElement | undefined

	async function revoke(name: string, revokeButton: HTMLButtonElement) {
		if (!(await confirm({ name }))) return
		// Focus moves to a neighbour's button before the row goes, or to Restore.
		const row = revokeButton.closest('li')
		const next = (
			row?.nextElementSibling ?? row?.previousElementSibling
		)?.querySelector('button')
		next?.focus()
		setTokens((list) => list.filter((token) => token.name !== name))
		if (!next) {
			flush()
			reset?.focus()
		}
	}

	return (
		<div {...stylex.props(s.root)}>
			<p {...stylex.props(s.head)}>
				<IconLock aria-hidden="true" size={14} />
				API tokens
			</p>
			<Show
				when={tokens().length}
				fallback={
					<div {...stylex.props(s.empty)}>
						<p {...stylex.props(s.emptyText)}>No active tokens</p>
						<button
							ref={(element) => (reset = element)}
							type="button"
							{...button({ variant: 'secondary' })}
							onClick={() => setTokens(tokenSeed)}
						>
							Restore tokens
						</button>
					</div>
				}
			>
				<ul {...stylex.props(s.list)}>
					<For each={tokens()} keyed={(token) => token.name}>
						{(token, index) => (
							<li {...stylex.props(s.row, index() > 0 && s.ruled)}>
								<span {...stylex.props(s.text)}>
									<span {...stylex.props(s.name)}>{token().name}</span>
									<span {...stylex.props(s.id)}>{token().id}</span>
								</span>
								<button
									type="button"
									aria-label={`Revoke ${token().name}`}
									{...button(
										{ variant: 'secondary', size: 'compact' },
										s.revoke,
									)}
									onClick={(event) => revoke(token().name, event.currentTarget)}
								>
									Revoke
								</button>
							</li>
						)}
					</For>
				</ul>
			</Show>
			<AlertDialog controller={confirm.controller}>
				<AlertDialogBackdrop />
				<AlertDialogContent<{ name: string }>>
					{(state) => (
						<>
							<span {...stylex.props(s.alertIcon)}>
								<IconLock aria-hidden="true" size={14} />
							</span>
							<AlertDialogTitle>Revoke {state.payload?.name}?</AlertDialogTitle>
							<AlertDialogDescription>
								Anything still using this token starts getting 401s right away.
							</AlertDialogDescription>
							<div {...stylex.props(s.actions)}>
								<AlertDialogClose
									render={(props) => (
										<button {...props} {...button({ variant: 'secondary' })}>
											Keep it
										</button>
									)}
								/>
								<AlertDialogClose
									value="confirm"
									render={(props) => (
										<button {...props} {...button({ color: 'danger' })}>
											Revoke token
										</button>
									)}
								/>
							</div>
						</>
					)}
				</AlertDialogContent>
			</AlertDialog>
		</div>
	)
}
