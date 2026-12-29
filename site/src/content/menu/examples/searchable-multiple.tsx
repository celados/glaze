import { Select, SelectContent, SelectTrigger } from '@celados/glaze/select'
import { createSignal } from 'solid-js'

const labels = [
	'Bug',
	'Feature',
	'Docs',
	'Design',
	'Performance',
	'Accessibility',
	'Refactor',
	'Testing',
	'Infrastructure',
	'Security',
	'Good first issue',
	'Help wanted',
]

export default function MenuSearchableMultiple() {
	const [picked, setPicked] = createSignal<string[]>(['Bug', 'Design'])
	return (
		<Select
			multiple
			items={labels}
			value={picked()}
			onValueChange={setPicked}
			placeholder="Labels"
		>
			<SelectTrigger aria-label="Labels" variant="borderless" />
			<SelectContent
				search
				searchLabel="Search labels"
				searchPlaceholder="Search labels"
				emptyText="No labels found"
			/>
		</Select>
	)
}
