import { Button } from '@celados/glaze/button'

export default function ButtonColor() {
	return (
		<>
			<Button label="Brand" />
			<Button color="gray" label="Gray" />
			<Button color="success" label="Approve" />
			<Button color="danger" label="Delete" />
			<Button highContrast label="High contrast" />
		</>
	)
}
