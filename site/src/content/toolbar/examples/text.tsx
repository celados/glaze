import { IconChevronDown, IconPencil } from '@celados/glaze/icons'
import { Menu, MenuContent, MenuItem, MenuTrigger } from '@celados/glaze/menu'
import {
	Toolbar,
	ToolbarButton,
	ToolbarSeparator,
} from '@celados/glaze/toolbar'

export default function ToolbarText() {
	return (
		<Toolbar aria-label="Document">
			<ToolbarButton icon={IconPencil} label="Edit" />
			<ToolbarButton label="Save" shortcut="mod+s" />
			<ToolbarSeparator />
			<Menu>
				<ToolbarButton
					label="Insert"
					trailingIcon={IconChevronDown}
					render={(props) => <MenuTrigger {...props} />}
				/>
				<MenuContent>
					<MenuItem value="image" label="Image" />
					<MenuItem value="table" label="Table" />
					<MenuItem value="divider" label="Divider" />
				</MenuContent>
			</Menu>
		</Toolbar>
	)
}
