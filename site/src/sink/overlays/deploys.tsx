// Ported from vercel-labs/ui apps/docs/app/sink/tiles/overlays.tsx §11 (@ui-sdk/solid@0.1.0-beta.24,
// Apache-2.0): row menus with submenus, each trigger wearing a tooltip.
import {
	IconCopy,
	IconExternalLink,
	IconGitBranch,
	IconMoreHorizontal,
	IconRefreshCw,
	IconRocket,
	IconSquareTerminal,
} from '@celados/glaze/icons'
import {
	Menu,
	MenuContent,
	MenuItem,
	MenuSeparator,
	MenuSub,
	MenuSubContent,
	MenuSubTrigger,
	MenuTrigger,
} from '@celados/glaze/menu'
import { button, buttonStyle } from '@celados/glaze/stylex/button'
import {
	colors,
	font,
	shadows,
	shape,
	typography,
} from '@celados/glaze/tokens.stylex'
import { danger, success, warning } from '@celados/glaze/tokens/status.stylex'
import { Tooltip, TooltipContent, TooltipTrigger } from '@celados/glaze/tooltip'
import * as stylex from '@stylexjs/stylex'
import { createSignal, For } from 'solid-js'

type Status = 'Ready' | 'Building' | 'Error'

const deployRows: {
	sha: string
	message: string
	branch: string
	status: Status
	age: string
	prod: boolean
}[] = [
	{
		sha: 'd8f3a1c',
		message: 'Cap webhook backoff at 30s',
		branch: 'main',
		status: 'Ready',
		age: '2m',
		prod: true,
	},
	{
		sha: '41be09f',
		message: 'Spend limits on the billing page',
		branch: 'feat/spend-limits',
		status: 'Building',
		age: '6m',
		prod: false,
	},
	{
		sha: '9c27e4d',
		message: 'Move sessions to Redis 7',
		branch: 'infra/redis-7',
		status: 'Error',
		age: '1h',
		prod: false,
	},
]

const deployActions: Record<string, (sha: string) => string> = {
	visit: (sha) => `Opened preview for ${sha}`,
	redeploy: (sha) => `Redeploying ${sha}`,
	promote: (sha) => `Promoted ${sha} to production`,
	'copy-url': (sha) => `Copied ${sha}.preview.relay.app`,
	'copy-sha': (sha) => `Copied ${sha}`,
	'copy-branch': () => 'Copied branch name',
	logs: (sha) => `Opened logs for ${sha}`,
}

const narrow = '@media (max-width: 640px)'

const s = stylex.create({
	root: { width: '100%', maxWidth: 560 },
	head: {
		display: 'flex',
		alignItems: 'baseline',
		justifyContent: 'space-between',
		gap: 16,
		marginBottom: 8,
		paddingInline: 4,
	},
	title: {
		margin: 0,
		fontSize: typography.fontSize5,
		fontVariationSettings: font.semibold,
	},
	note: {
		minWidth: 0,
		overflow: 'hidden',
		whiteSpace: 'nowrap',
		textOverflow: 'ellipsis',
		fontSize: 12.5,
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
		display: 'grid',
		gridTemplateColumns: {
			default: '88px minmax(0, 1fr) 148px 28px 30px',
			[narrow]: '82px minmax(0, 1fr) 30px',
		},
		alignItems: 'center',
		gap: 12,
		height: 46,
		paddingInline: '12px 6px',
	},
	ruled: {
		borderTopWidth: 1,
		borderTopStyle: 'solid',
		borderTopColor: colors.border,
	},
	status: {
		display: 'inline-flex',
		alignItems: 'center',
		gap: 7,
		fontSize: 13,
		fontVariationSettings: font.semibold,
	},
	dot: {
		flex: 'none',
		width: 7,
		height: 7,
		borderRadius: '50%',
	},
	Ready: { backgroundColor: success.primary },
	Building: { backgroundColor: warning.primary },
	Error: { backgroundColor: danger.primary },
	msg: {
		display: 'flex',
		flexDirection: 'column',
		minWidth: 0,
		lineHeight: 1.3,
	},
	text: {
		overflow: 'hidden',
		whiteSpace: 'nowrap',
		textOverflow: 'ellipsis',
		fontSize: 13.5,
		fontVariationSettings: font.semibold,
	},
	sha: {
		fontFamily: font.mono,
		fontSize: 11.5,
		lineHeight: 1.3,
		color: colors.mutedForeground,
	},
	branch: {
		display: { default: 'flex', [narrow]: 'none' },
		alignItems: 'center',
		gap: 6,
		minWidth: 0,
		overflow: 'hidden',
		whiteSpace: 'nowrap',
		fontFamily: font.mono,
		fontSize: typography.fontSize3,
		color: colors.mutedForeground,
	},
	branchText: { overflow: 'hidden', textOverflow: 'ellipsis' },
	branchIcon: { flex: 'none', width: 14, height: 14 },
	age: {
		display: { default: 'block', [narrow]: 'none' },
		textAlign: 'end',
		fontSize: 12.5,
		fontVariantNumeric: 'tabular-nums',
		color: colors.mutedForeground,
	},
})

/** Each row's ⋯ opens its actions; the note says what ran. */
export default function Deploys() {
	const [note, setNote] = createSignal('')
	return (
		<div {...stylex.attrs(s.root)}>
			<div {...stylex.attrs(s.head)}>
				<p {...stylex.attrs(s.title)}>Deployments</p>
				<output {...stylex.attrs(s.note)}>{note()}</output>
			</div>
			<ul {...stylex.attrs(s.list)}>
				<For each={deployRows}>
					{(row, i) => (
						<li {...stylex.attrs(s.row, i() > 0 && s.ruled)}>
							<span {...stylex.attrs(s.status)}>
								<span
									aria-hidden="true"
									{...stylex.attrs(s.dot, s[row.status])}
								/>
								{row.status}
							</span>
							<span {...stylex.attrs(s.msg)}>
								<span {...stylex.attrs(s.text)}>{row.message}</span>
								<span {...stylex.attrs(s.sha)}>{row.sha}</span>
							</span>
							<span {...stylex.attrs(s.branch)}>
								<IconGitBranch
									aria-hidden="true"
									{...stylex.attrs(s.branchIcon)}
								/>
								<span {...stylex.attrs(s.branchText)}>{row.branch}</span>
							</span>
							<span {...stylex.attrs(s.age)}>{row.age}</span>
							<Menu
								onAction={(value) =>
									setNote(deployActions[value]?.(row.sha) ?? '')
								}
							>
								<Tooltip delay={400}>
									<TooltipTrigger
										render={(tip) => (
											<MenuTrigger
												{...tip}
												aria-label={`Actions for ${row.sha}`}
												render={(trigger, state) => (
													<button
														{...trigger}
														{...button({
															variant: 'ghost',
															iconOnly: true,
															size: 'compact',
															active: state.open,
														})}
													>
														<IconMoreHorizontal {...buttonStyle().icon()} />
													</button>
												)}
											/>
										)}
									/>
									<TooltipContent side="top" sideOffset={6}>
										More actions
									</TooltipContent>
								</Tooltip>
								<MenuContent align="end" collisionPadding={12}>
									<MenuItem
										value="visit"
										label="Visit preview"
										icon={IconExternalLink}
									/>
									<MenuItem
										value="redeploy"
										label="Redeploy"
										icon={IconRefreshCw}
									/>
									<MenuItem
										value="promote"
										label="Promote to production"
										icon={IconRocket}
										disabled={row.prod}
									/>
									<MenuSub>
										<MenuSubTrigger label="Copy" icon={IconCopy} />
										<MenuSubContent collisionPadding={12}>
											<MenuItem value="copy-url" label="Preview URL" />
											<MenuItem value="copy-sha" label="Commit SHA" />
											<MenuItem value="copy-branch" label="Branch name" />
										</MenuSubContent>
									</MenuSub>
									<MenuSeparator />
									<MenuItem
										value="logs"
										label="Runtime logs"
										icon={IconSquareTerminal}
									/>
								</MenuContent>
							</Menu>
						</li>
					)}
				</For>
			</ul>
		</div>
	)
}
