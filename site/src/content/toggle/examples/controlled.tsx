import { IconStar } from '@celados/glaze/icons'
import { Toggle } from '@celados/glaze/toggle'
import { createSignal } from 'solid-js'

export default function ToggleControlled() {
	const [pressed, setPressed] = createSignal(false)
	return (
		<>
			<Toggle
				label="Star"
				icon={IconStar}
				pressed={pressed()}
				onPressedChange={setPressed}
			/>
			<output>{pressed() ? 'Starred' : 'Not starred'}</output>
		</>
	)
}
