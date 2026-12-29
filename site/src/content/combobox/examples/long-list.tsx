import {
	Combobox,
	ComboboxContent,
	ComboboxInput,
} from '@celados/glaze/combobox'
import { IconGlobe } from '@celados/glaze/icons'
import * as stylex from '@stylexjs/stylex'

const s = stylex.create({ column: { width: 280, maxWidth: '100%' } })

const timezones = [
	'Pacific/Honolulu',
	'America/Anchorage',
	'America/Los_Angeles',
	'America/Denver',
	'America/Chicago',
	'America/New_York',
	'America/Sao_Paulo',
	'Atlantic/Azores',
	'Europe/London',
	'Europe/Paris',
	'Europe/Helsinki',
	'Europe/Moscow',
	'Asia/Dubai',
	'Asia/Kolkata',
	'Asia/Singapore',
	'Asia/Tokyo',
	'Australia/Sydney',
	'Pacific/Auckland',
]

export default function ComboboxLongList() {
	return (
		<div {...stylex.props(s.column)}>
			<Combobox items={timezones}>
				<ComboboxInput
					aria-label="Timezone"
					icon={IconGlobe}
					placeholder="Search timezones…"
				/>
				<ComboboxContent emptyText="No timezone matches." />
			</Combobox>
		</div>
	)
}
