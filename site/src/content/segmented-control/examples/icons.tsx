import { IconLayoutGrid, IconMenu } from '@celados/glaze/icons'
import {
	SegmentedControl,
	SegmentedControlItem,
} from '@celados/glaze/segmented-control'

export default function SegmentedControlIcons() {
	return (
		<SegmentedControl aria-label="View" defaultValue="list">
			<SegmentedControlItem value="list" label="List" icon={IconMenu} />
			<SegmentedControlItem value="grid" label="Grid" icon={IconLayoutGrid} />
		</SegmentedControl>
	)
}
