import { IconBell, IconMail, IconShield, IconUser } from '@celados/glaze/icons'
import {
	Select,
	SelectContent,
	SelectGroup,
	SelectGroupLabel,
	SelectItem,
	SelectSeparator,
	SelectTrigger,
} from '@celados/glaze/select'

export default function SelectGroups() {
	return (
		<Select
			items={[
				{
					type: 'group',
					label: 'Account',
					items: [
						{ value: 'profile', label: 'Profile' },
						{ value: 'email', label: 'Email' },
					],
				},
				{ type: 'separator' },
				{
					type: 'group',
					label: 'Preferences',
					items: [
						{ value: 'notifications', label: 'Notifications' },
						{ value: 'privacy', label: 'Privacy' },
					],
				},
			]}
			placeholder="Settings…"
		>
			<SelectTrigger aria-label="Settings" />
			<SelectContent>
				<SelectGroup>
					<SelectGroupLabel>Account</SelectGroupLabel>
					<SelectItem value="profile" label="Profile" icon={IconUser} />
					<SelectItem value="email" label="Email" icon={IconMail} />
				</SelectGroup>
				<SelectSeparator />
				<SelectGroup>
					<SelectGroupLabel>Preferences</SelectGroupLabel>
					<SelectItem
						value="notifications"
						label="Notifications"
						icon={IconBell}
					/>
					<SelectItem value="privacy" label="Privacy" icon={IconShield} />
				</SelectGroup>
			</SelectContent>
		</Select>
	)
}
