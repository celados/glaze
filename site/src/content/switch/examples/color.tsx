import { Switch } from '@celados/glaze/switch'

export default function SwitchColor() {
	return (
		<>
			<Switch label="Brand" defaultChecked />
			<Switch label="Success" color="success" defaultChecked />
			<Switch label="Danger" color="danger" defaultChecked />
			<Switch label="Gray" color="gray" defaultChecked />
		</>
	)
}
