import { createSignal } from 'solid-js'

import {
	SegmentedControl,
	SegmentedControlItem,
} from '../../../../src/components/segmented-control'

export const claim =
	'[data-slot="segmented-control"], [data-slot="segmented-control-item"]'

export function Fixture() {
	const [value, setValue] = createSignal<string | null>('segment-b')
	return (
		<section data-testid="segmented-controls">
			<SegmentedControl
				aria-label="Segments"
				name="segment"
				value={value()}
				onValueChange={(next) => setValue(next)}
			>
				<SegmentedControlItem value="segment-a" label="Segment A" />
				<SegmentedControlItem value="segment-b" label="Segment B" />
			</SegmentedControl>
		</section>
	)
}
