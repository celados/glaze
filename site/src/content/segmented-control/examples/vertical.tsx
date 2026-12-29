import {
	SegmentedControl,
	SegmentedControlItem,
} from '@celados/glaze/segmented-control'

export default function SegmentedControlVertical() {
	return (
		<SegmentedControl
			aria-label="Alignment"
			orientation="vertical"
			defaultValue="center"
		>
			<SegmentedControlItem value="start" label="Start" />
			<SegmentedControlItem value="center" label="Center" />
			<SegmentedControlItem value="end" label="End" />
		</SegmentedControl>
	)
}
