import {
	Menu,
	MenuCheckboxItem,
	MenuContent,
	MenuTrigger,
} from '@celados/glaze/menu'
import { button } from '@celados/glaze/stylex/button'
import { createSignal, For } from 'solid-js'

const statuses = [
	'Open',
	'In progress',
	'In review',
	'Blocked',
	'Done',
	'Archived',
]

export default function MenuMultiple() {
	const [checked, setChecked] = createSignal([
		'Open',
		'In progress',
		'In review',
	])
	const toggle = (status: string, on: boolean) =>
		setChecked((current) =>
			on ? [...current, status] : current.filter((s) => s !== status),
		)
	return (
		<Menu>
			<MenuTrigger
				render={(props) => (
					<button {...props} {...button({ variant: 'ghost' })}>
						Status
					</button>
				)}
			/>
			<MenuContent>
				<For each={statuses}>
					{(status) => (
						<MenuCheckboxItem
							value={status}
							label={status}
							checked={checked().includes(status)}
							onCheckedChange={(on) => toggle(status, on)}
						/>
					)}
				</For>
			</MenuContent>
		</Menu>
	)
}
