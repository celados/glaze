import { Radio, RadioGroup } from '@celados/glaze/radio'

export default function RadioColor() {
	return (
		<>
			<RadioGroup aria-label="Brand" defaultValue="on">
				<Radio index={0} value="on" label="Brand" />
			</RadioGroup>
			<RadioGroup aria-label="Success" color="success" defaultValue="on">
				<Radio index={0} value="on" label="Success" />
			</RadioGroup>
			<RadioGroup aria-label="Danger" color="danger" defaultValue="on">
				<Radio index={0} value="on" label="Danger" />
			</RadioGroup>
		</>
	)
}
