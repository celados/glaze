import { Toggle } from '@celados/glaze/toggle'

export default function ToggleColor() {
	return (
		<>
			<Toggle label="Brand" defaultPressed />
			<Toggle label="Danger" color="danger" defaultPressed />
			<Toggle label="Success" color="success" defaultPressed />
			<Toggle label="Gray" color="gray" defaultPressed />
			<Toggle label="High contrast" highContrast defaultPressed />
		</>
	)
}
