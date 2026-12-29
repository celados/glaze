import { Switch } from '@celados/glaze/switch'
import { createSignal } from 'solid-js'

export default function SwitchBasic() {
	const [checked, setChecked] = createSignal(false)
	return (
		<Switch
			label="Notifications"
			checked={checked()}
			onCheckedChange={setChecked}
		/>
	)
}
