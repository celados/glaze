import { Select, SelectContent, SelectTrigger } from '@celados/glaze/select'
import { createSignal } from 'solid-js'

const roles = [
	{ value: 'admin', label: 'Admin' },
	{ value: 'editor', label: 'Editor' },
	{ value: 'viewer', label: 'Viewer' },
]

export default function SelectError() {
	const [role, setRole] = createSignal<string | null>(null)
	return (
		<Select
			items={roles}
			value={role()}
			onValueChange={setRole}
			placeholder="Select a role…"
		>
			<SelectTrigger
				aria-label="Role"
				error={role() ? undefined : 'Please select a role to continue.'}
			/>
			<SelectContent />
		</Select>
	)
}
