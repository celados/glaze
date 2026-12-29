import { createSignal } from 'solid-js'

import { Toggle, ToggleGroup } from '../../../../src/components/toggle'

export const claim = '[data-slot="toggle"], [data-slot="toggle-group"]'

export function Fixture() {
	const [pinned, setPinned] = createSignal(true)
	const [value, setValue] = createSignal(['italic'])
	return (
		<section data-testid="toggles">
			<Toggle label="Toggle uncontrolled" />
			<Toggle
				label="Toggle controlled"
				pressed={pinned()}
				onPressedChange={(next) => setPinned(next)}
			/>
			<ToggleGroup
				multiple
				aria-label="Toggle formatting"
				value={value()}
				onValueChange={(next) => setValue(next)}
			>
				<Toggle value="bold" label="Toggle bold" />
				<Toggle value="italic" label="Toggle italic" />
			</ToggleGroup>
		</section>
	)
}
