import { IconArrowLeft, IconArrowRight, IconMinus } from '@celados/glaze/icons'
import { Toggle, ToggleGroup } from '@celados/glaze/toggle'
import { createSignal } from 'solid-js'

export default function ToggleGroupSingle() {
	const [value, setValue] = createSignal(['start'])
	return (
		<ToggleGroup
			aria-label="Text alignment"
			value={value()}
			onValueChange={setValue}
			deselectable={false}
		>
			<Toggle value="start" label="Start" icon={IconArrowLeft} mirror />
			<Toggle value="center" label="Center" icon={IconMinus} />
			<Toggle value="end" label="End" icon={IconArrowRight} mirror />
		</ToggleGroup>
	)
}
