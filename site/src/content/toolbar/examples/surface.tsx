import { IconCopy, IconPencil, IconTrash } from '@celados/glaze/icons'
import {
	Toolbar,
	ToolbarButton,
	ToolbarSeparator,
} from '@celados/glaze/toolbar'

export default function ToolbarSurface() {
	return (
		<Toolbar aria-label="Selection" surface>
			<ToolbarButton icon={IconPencil} label="Edit" />
			<ToolbarButton icon={IconCopy} label="Duplicate" />
			<ToolbarSeparator />
			<ToolbarButton icon={IconTrash} aria-label="Delete" />
		</Toolbar>
	)
}
