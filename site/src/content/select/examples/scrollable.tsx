import { IconGlobe } from '@celados/glaze/icons'
import { Select, SelectContent, SelectTrigger } from '@celados/glaze/select'
import { createSignal } from 'solid-js'

const timezones = [
	{ value: 'utc-8', label: '(UTC-8) Pacific Time' },
	{ value: 'utc-7', label: '(UTC-7) Mountain Time' },
	{ value: 'utc-6', label: '(UTC-6) Central Time' },
	{ value: 'utc-5', label: '(UTC-5) Eastern Time' },
	{ value: 'utc-4', label: '(UTC-4) Atlantic Time' },
	{ value: 'utc-3', label: '(UTC-3) Buenos Aires' },
	{ value: 'utc-1', label: '(UTC-1) Azores' },
	{ value: 'utc+0', label: '(UTC+0) London' },
	{ value: 'utc+1', label: '(UTC+1) Paris' },
	{ value: 'utc+2', label: '(UTC+2) Helsinki' },
	{ value: 'utc+3', label: '(UTC+3) Moscow' },
	{ value: 'utc+5:30', label: '(UTC+5:30) Mumbai' },
	{ value: 'utc+8', label: '(UTC+8) Singapore' },
	{ value: 'utc+9', label: '(UTC+9) Tokyo' },
	{ value: 'utc+10', label: '(UTC+10) Sydney' },
	{ value: 'utc+12', label: '(UTC+12) Auckland' },
]

export default function SelectScrollable() {
	const [timezone, setTimezone] = createSignal<string | null>(null)
	return (
		<Select
			items={timezones}
			value={timezone()}
			onValueChange={setTimezone}
			placeholder="Select timezone…"
		>
			<SelectTrigger icon={IconGlobe} aria-label="Timezone" />
			<SelectContent />
		</Select>
	)
}
