import { IconMonitor, IconMoon, IconSun } from '@celados/glaze/icons'
import {
	SegmentedControl,
	SegmentedControlItem,
} from '@celados/glaze/segmented-control'

// A component takes the icon itself, not an element: it renders the glyph at
// its own size and stroke, and thickens it on hover and when checked.
export default function IconsComponentProp() {
	return (
		<SegmentedControl aria-label="Appearance" defaultValue="system">
			<SegmentedControlItem value="light" label="Light" icon={IconSun} />
			<SegmentedControlItem value="dark" label="Dark" icon={IconMoon} />
			<SegmentedControlItem value="system" label="System" icon={IconMonitor} />
		</SegmentedControl>
	)
}
