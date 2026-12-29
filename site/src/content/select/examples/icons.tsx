import { IconMonitor, IconMoon, IconSun } from '@celados/glaze/icons'
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
} from '@celados/glaze/select'
import { createSignal } from 'solid-js'

const themes = [
	{ value: 'system', label: 'System' },
	{ value: 'light', label: 'Light' },
	{ value: 'dark', label: 'Dark' },
]

export default function SelectIcons() {
	const [theme, setTheme] = createSignal<string | null>('system')
	return (
		<Select
			items={themes}
			value={theme()}
			onValueChange={setTheme}
			placeholder="Theme"
		>
			<SelectTrigger aria-label="Theme" />
			<SelectContent>
				<SelectItem value="system" label="System" icon={IconMonitor} />
				<SelectItem value="light" label="Light" icon={IconSun} />
				<SelectItem value="dark" label="Dark" icon={IconMoon} />
			</SelectContent>
		</Select>
	)
}
