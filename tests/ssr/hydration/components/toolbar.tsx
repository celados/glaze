import {
	Toolbar,
	ToolbarButton,
	ToolbarSeparator,
} from '../../../../src/components/toolbar'

export const claim = '[data-slot^="toolbar"]'

export function Fixture() {
	return (
		<Toolbar aria-label="Server tools">
			<ToolbarButton label="Server cut" />
			<ToolbarButton label="Server copy" />
			<ToolbarSeparator />
			<ToolbarButton label="Server paste" disabled />
		</Toolbar>
	)
}
