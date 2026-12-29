import {
	IconCheck,
	IconChevronDown,
	IconLock,
	IconUser,
	IconUsers,
	IconX,
} from '@celados/glaze/icons'
import { button } from '@celados/glaze/stylex/button'
import { surface } from '@celados/glaze/stylex/surface'
import { text } from '@celados/glaze/stylex/text'
import { colors, font, shape, size } from '@celados/glaze/tokens.stylex'
import * as stylex from '@stylexjs/stylex'
import { For } from 'solid-js'

// The same invite dialog, its role dropdown lifted two levels off the dialog:
// surface 5 for the dialog, surface 7 for the menu, nothing passed between
// them but the level. A static picture, so the menu stays open.

const s = stylex.create({
	ground: {
		display: 'flex',
		flexDirection: 'column',
		alignItems: 'center',
		gap: 24,
		width: '100%',
		paddingBlock: 32,
		paddingInline: 16,
		boxSizing: 'border-box',
	},
	dialog: {
		display: 'flex',
		flexDirection: 'column',
		gap: 20,
		width: '100%',
		maxWidth: 320,
		padding: 24,
		boxSizing: 'border-box',
		borderRadius: shape.panel,
	},
	header: { display: 'flex', alignItems: 'center', gap: 12 },
	avatar: {
		display: 'grid',
		placeItems: 'center',
		flexShrink: 0,
		width: 28,
		height: 28,
		borderRadius: '50%',
		fontSize: size.caption,
		lineHeight: size.captionLine,
		fontVariationSettings: font.semibold,
		color: colors.background,
		backgroundColor: colors.foreground,
	},
	grow: { flexGrow: 1 },
	close: { display: 'flex', color: colors.mutedForeground },
	field: { display: 'flex', flexDirection: 'column', gap: 8 },
	textarea: {
		paddingBlock: 8,
		paddingInline: 12,
		fontFamily: 'inherit',
		fontSize: size.body,
		lineHeight: size.bodyLine,
		color: colors.foreground,
		backgroundColor: 'transparent',
		borderWidth: 1,
		borderStyle: 'solid',
		borderColor: colors.border,
		borderRadius: shape.item,
		resize: 'none',
		outline: 'none',
		'::placeholder': { color: colors.mutedForeground },
	},
	trigger: {
		display: 'flex',
		alignItems: 'center',
		justifyContent: 'space-between',
		height: 40,
		paddingInline: 12,
		fontSize: size.body,
		color: colors.foreground,
		backgroundColor: colors.active,
		borderWidth: 1,
		borderStyle: 'solid',
		borderColor: colors.border,
		borderRadius: shape.item,
	},
	chevron: {
		width: 14,
		height: 14,
		color: colors.mutedForeground,
		transform: 'rotate(180deg)',
	},
	menu: {
		display: 'flex',
		flexDirection: 'column',
		marginTop: -1,
		padding: 4,
		borderRadius: shape.menuContainer,
	},
	role: {
		display: 'flex',
		alignItems: 'flex-start',
		gap: 12,
		paddingBlock: 10,
		paddingInline: 12,
		borderRadius: shape.menuItem,
	},
	checked: { backgroundColor: colors.active },
	roleIcon: { flexShrink: 0, width: 18, height: 18, marginTop: 2 },
	roleText: { display: 'flex', flexDirection: 'column', gap: 2, flexGrow: 1 },
	tick: { flexShrink: 0, width: 16, height: 16, marginTop: 2 },
	actions: {
		display: 'flex',
		justifyContent: 'flex-end',
		gap: 8,
		paddingTop: 8,
	},
	legend: {
		display: 'flex',
		flexWrap: 'wrap',
		justifyContent: 'center',
		gap: 16,
	},
	swatch: { display: 'flex', alignItems: 'center', gap: 8 },
	chip: {
		width: 12,
		height: 12,
		borderRadius: 3,
		boxShadow: `inset 0 0 0 1px ${colors.border}`,
	},
	hex: { fontFamily: font.mono },
	fill: (color: string) => ({ backgroundColor: color }),
})

const roles = [
	{
		icon: IconUsers,
		label: 'Workspace owner',
		description: 'Can change workspace settings and invite new members',
	},
	{
		icon: IconUser,
		label: 'Member',
		description: "Can't change workspace settings or invite new members",
		checked: true,
	},
	{
		icon: IconLock,
		label: 'Restricted member',
		description: 'Can only see and edit content they created',
	},
]

const swatches = [
	{ title: 'Page background', hex: '#171717' },
	{ title: 'Dialog', hex: '#333333' },
	{ title: 'Role dropdown', hex: '#414141' },
]

export default function SurfacesInvite() {
	return (
		<div {...stylex.attrs(s.ground)}>
			<div {...surface({ level: 5, scope: true }, s.dialog)}>
				<div {...stylex.attrs(s.header)}>
					<span {...stylex.attrs(s.avatar)}>M</span>
					<span {...text({ role: 'title' }, s.grow)}>
						Invite to your workspace
					</span>
					<IconX {...stylex.attrs(s.close)} aria-hidden="true" />
				</div>
				<label {...stylex.attrs(s.field)}>
					<span {...text()}>Email</span>
					<textarea
						readonly
						rows={2}
						placeholder="email@gmail.com, email2@gmail.com..."
						{...stylex.attrs(s.textarea)}
					/>
				</label>
				<div {...stylex.attrs(s.field)}>
					<span {...text()}>Select role</span>
					<div {...stylex.attrs(s.trigger)}>
						<span>Member</span>
						<IconChevronDown {...stylex.attrs(s.chevron)} aria-hidden="true" />
					</div>
					{/* Two levels above the dialog it opens in. */}
					<div {...surface({ level: 7, shadow: 3 }, s.menu)}>
						<For each={roles}>
							{(role) => (
								<div {...stylex.attrs(s.role, role.checked && s.checked)}>
									<role.icon
										{...text(
											{ tone: role.checked ? 'default' : 'muted' },
											s.roleIcon,
										)}
										aria-hidden="true"
									/>
									<span {...stylex.attrs(s.roleText)}>
										<span
											{...text({
												tone: role.checked ? 'default' : 'muted',
												weight: role.checked ? 'semibold' : 'normal',
											})}
										>
											{role.label}
										</span>
										<span {...text({ role: 'caption', tone: 'muted' })}>
											{role.description}
										</span>
									</span>
									{role.checked && (
										<IconCheck {...stylex.attrs(s.tick)} aria-hidden="true" />
									)}
								</div>
							)}
						</For>
					</div>
				</div>
				<div {...stylex.attrs(s.actions)}>
					<button type="button" {...button({ variant: 'ghost' })}>
						Cancel
					</button>
					<button type="button" disabled {...button()}>
						Send invites
					</button>
				</div>
			</div>
			<div {...stylex.attrs(s.legend)}>
				<For each={swatches}>
					{(swatch) => (
						<span {...text({ role: 'caption' }, s.swatch)}>
							<span {...stylex.attrs(s.chip, s.fill(swatch.hex))} />
							<span>{swatch.title}</span>
							<span {...stylex.attrs(s.hex)}>{swatch.hex}</span>
						</span>
					)}
				</For>
			</div>
		</div>
	)
}
