import { IconCopy } from '@celados/glaze/icons'
import { Toolbar, ToolbarButton, ToolbarInput } from '@celados/glaze/toolbar'

export default function ToolbarField() {
	return (
		<Toolbar aria-label="Search tools">
			<ToolbarButton icon={IconCopy} aria-label="Copy" />
			<ToolbarInput aria-label="Find" placeholder="Find" />
			<ToolbarButton label="Next" />
		</Toolbar>
	)
}
