import { IconPin } from '@celados/glaze/icons'
import { Toggle } from '@celados/glaze/toggle'

export default function ToggleDisabled() {
	return (
		<>
			<Toggle label="Archive" disabled />
			<Toggle label="Pinned" icon={IconPin} disabled defaultPressed />
			<Toggle label="Lock" disabled focusableWhenDisabled />
		</>
	)
}
