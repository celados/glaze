import { Select, SelectContent, SelectTrigger } from '@celados/glaze/select'
import { createSignal } from 'solid-js'

const countries = [
	{
		type: 'group' as const,
		label: 'Americas',
		items: [
			{ value: 'br', label: 'Brazil' },
			{ value: 'ca', label: 'Canada' },
			{ value: 'mx', label: 'Mexico' },
		],
	},
	{
		type: 'group' as const,
		label: 'Europe',
		items: [
			{ value: 'fr', label: 'France' },
			{ value: 'de', label: 'Germany' },
			{ value: 'es', label: 'Spain' },
		],
	},
	{
		type: 'group' as const,
		label: 'Asia Pacific',
		items: [
			{ value: 'au', label: 'Australia' },
			{ value: 'jp', label: 'Japan' },
			{ value: 'sg', label: 'Singapore' },
		],
	},
]

export default function SelectSearch() {
	const [country, setCountry] = createSignal<string | null>(null)
	return (
		<Select
			items={countries}
			value={country()}
			onValueChange={setCountry}
			placeholder="Select a country"
		>
			<SelectTrigger aria-label="Country" />
			<SelectContent
				search
				searchLabel="Search countries"
				searchPlaceholder="Search countries…"
				emptyText="No countries found."
			/>
		</Select>
	)
}
