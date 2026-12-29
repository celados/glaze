import { Toggle, ToggleGroup } from '@celados/glaze/toggle'

export default function ToggleGroupMultiple() {
	return (
		<ToggleGroup multiple aria-label="Text formatting" defaultValue={['bold']}>
			<Toggle value="bold" label="Bold" />
			<Toggle value="italic" label="Italic" />
			<Toggle value="underline" label="Underline" />
		</ToggleGroup>
	)
}
