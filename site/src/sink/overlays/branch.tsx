// Ported from vercel-labs/ui apps/docs/app/sink/tiles/overlays.tsx §13 (@ui-sdk/solid@0.1.0-beta.24,
// Apache-2.0): a menu item that opens a dialog through its controller.
import {
	createDialogController,
	Dialog,
	DialogBackdrop,
	DialogClose,
	DialogContent,
	DialogDescription,
	DialogTitle,
} from '@celados/glaze/dialog'
import { Field, FieldControl, FieldLabel } from '@celados/glaze/field'
import {
	IconCopy,
	IconGitBranch,
	IconGitPullRequest,
	IconMoreHorizontal,
	IconPencil,
} from '@celados/glaze/icons'
import { Menu, MenuContent, MenuItem, MenuTrigger } from '@celados/glaze/menu'
import { button, buttonStyle } from '@celados/glaze/stylex/button'
import {
	brand,
	colors,
	font,
	shadows,
	shape,
} from '@celados/glaze/tokens.stylex'
import * as stylex from '@stylexjs/stylex'
import { createSignal } from 'solid-js'

const s = stylex.create({
	root: { width: '100%', maxWidth: 260 },
	card: {
		position: 'relative',
		display: 'grid',
		gridTemplateColumns: '40px minmax(0, 1fr) auto',
		alignItems: 'center',
		columnGap: 12,
		paddingBlock: '16px 14px',
		paddingInline: 16,
		borderRadius: 18,
		backgroundColor: colors.card,
		boxShadow: shadows.shadow2,
	},
	icon: {
		display: 'grid',
		placeItems: 'center',
		width: 40,
		height: 40,
		borderRadius: shape.container,
		backgroundColor: brand.accent,
		color: brand.accentForeground,
	},
	glyph: { width: 16, height: 16 },
	text: {
		gridColumn: '1 / -1',
		gridRow: 2,
		display: 'flex',
		flexDirection: 'column',
		gap: 3,
		minWidth: 0,
		marginTop: 12,
		lineHeight: 1.3,
	},
	name: {
		overflow: 'hidden',
		whiteSpace: 'nowrap',
		textOverflow: 'ellipsis',
		fontFamily: font.mono,
		fontSize: 15,
		fontVariationSettings: font.semibold,
		lineHeight: 1.3,
	},
	meta: { fontSize: 12.5, color: colors.mutedForeground },
	pr: {
		gridColumn: '1 / -1',
		display: 'flex',
		alignItems: 'center',
		gap: 8,
		marginTop: 14,
		paddingTop: 12,
		borderTopWidth: 1,
		borderTopStyle: 'solid',
		borderTopColor: colors.border,
		fontSize: 12.5,
		color: colors.mutedForeground,
	},
	dots: { gridColumn: 3, gridRow: 1, alignSelf: 'start' },
	mono: { fontFamily: font.mono },
	actions: {
		display: 'flex',
		justifyContent: 'flex-end',
		gap: 8,
		marginTop: 4,
	},
})

/** The ⋯ menu's Rename… opens a dialog and awaits how it closed. */
export default function BranchRename() {
	const rename = createDialogController<undefined, string>()
	const [branch, setBranch] = createSignal('feat/usage-alerts')
	const [draft, setDraft] = createSignal('feat/usage-alerts')
	const [note, setNote] = createSignal('3 commits ahead of develop')

	async function startRename() {
		setDraft(branch())
		const { returnValue } = await rename.open()
		const clean = draft().trim().replace(/\s+/g, '-')
		if (returnValue === 'save' && clean && clean !== branch()) {
			setBranch(clean)
			setNote('Renamed on origin')
		}
	}

	return (
		<div {...stylex.attrs(s.root)}>
			<div {...stylex.attrs(s.card)}>
				<span {...stylex.attrs(s.icon)}>
					<IconGitBranch aria-hidden="true" {...stylex.attrs(s.glyph)} />
				</span>
				<span {...stylex.attrs(s.text)}>
					<span {...stylex.attrs(s.name)}>{branch()}</span>
					<span {...stylex.attrs(s.meta)}>{note()}</span>
				</span>
				<span {...stylex.attrs(s.pr)}>
					<IconGitPullRequest aria-hidden="true" {...stylex.attrs(s.glyph)} />
					Draft pull request · 2 reviewers
				</span>
				<Menu
					onAction={(value) => {
						if (value === 'copy') setNote('Name copied')
						if (value === 'compare') setNote('+148 −31 against develop')
					}}
				>
					<MenuTrigger
						aria-label="Branch actions"
						render={(trigger, state) => (
							<button
								{...trigger}
								{...button(
									{
										variant: 'ghost',
										iconOnly: true,
										size: 'compact',
										active: state.open,
									},
									s.dots,
								)}
							>
								<IconMoreHorizontal {...buttonStyle().icon()} />
							</button>
						)}
					/>
					<MenuContent align="end">
						<MenuItem
							label="Rename…"
							icon={IconPencil}
							onSelect={() => void startRename()}
						/>
						<MenuItem value="copy" label="Copy name" icon={IconCopy} />
						<MenuItem
							value="compare"
							label="Compare with develop"
							icon={IconGitPullRequest}
						/>
					</MenuContent>
				</Menu>
			</div>
			<Dialog controller={rename}>
				<DialogBackdrop />
				<DialogContent>
					<DialogTitle>Rename branch</DialogTitle>
					<DialogDescription>
						Open pull requests follow the new name.
					</DialogDescription>
					<Field>
						<FieldLabel>Branch name</FieldLabel>
						<FieldControl
							value={draft()}
							spellcheck={false}
							onInput={(event) => setDraft(event.currentTarget.value)}
							styles={s.mono}
						/>
					</Field>
					<div {...stylex.attrs(s.actions)}>
						<DialogClose
							render={(props) => (
								<button {...props} {...button({ variant: 'ghost' })}>
									Keep current
								</button>
							)}
						/>
						<DialogClose
							value="save"
							render={(props) => (
								<button {...props} {...button()}>
									Rename
								</button>
							)}
						/>
					</div>
				</DialogContent>
			</Dialog>
		</div>
	)
}
