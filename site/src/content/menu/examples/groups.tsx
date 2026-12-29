import {
	IconBell,
	IconMail,
	IconMonitor,
	IconPalette,
	IconSettings,
	IconShield,
} from '@celados/glaze/icons'
import {
	Listbox,
	ListboxGroup,
	ListboxGroupLabel,
	ListboxItem,
	ListboxSeparator,
} from '@celados/glaze/listbox'
import * as stylex from '@stylexjs/stylex'

const s = stylex.create({ column: { width: 288, maxWidth: '100%' } })

export default function MenuGroups() {
	return (
		<div {...stylex.props(s.column)}>
			<Listbox aria-label="Settings" deselectable>
				<ListboxGroup>
					<ListboxGroupLabel>Account</ListboxGroupLabel>
					<ListboxItem value="email" label="Email" icon={IconMail} />
					<ListboxItem
						value="notifications"
						label="Notifications"
						icon={IconBell}
					/>
					<ListboxItem value="privacy" label="Privacy" icon={IconShield} />
				</ListboxGroup>
				<ListboxSeparator />
				<ListboxGroup>
					<ListboxGroupLabel>Appearance</ListboxGroupLabel>
					<ListboxItem value="general" label="General" icon={IconSettings} />
					<ListboxItem value="theme" label="Theme" icon={IconPalette} />
					<ListboxItem value="display" label="Display" icon={IconMonitor} />
				</ListboxGroup>
			</Listbox>
		</div>
	)
}
