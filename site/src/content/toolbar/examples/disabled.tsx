import { IconRedo2, IconUndo2 } from '@celados/glaze/icons'
import {
	Toolbar,
	ToolbarButton,
	ToolbarSeparator,
} from '@celados/glaze/toolbar'

export default function ToolbarDisabled() {
	return (
		<Toolbar aria-label="History">
			<ToolbarButton icon={IconUndo2} aria-label="Undo" />
			<ToolbarButton icon={IconRedo2} aria-label="Redo" disabled />
			<ToolbarSeparator />
			<ToolbarButton label="Publish" />
		</Toolbar>
	)
}
