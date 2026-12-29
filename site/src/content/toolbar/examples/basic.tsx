import {
	IconAlignCenter,
	IconAlignLeft,
	IconAlignRight,
	IconBold,
	IconItalic,
	IconLink2,
	IconRedo2,
	IconUnderline,
	IconUndo2,
} from '@celados/glaze/icons'
import { Toggle, ToggleGroup } from '@celados/glaze/toggle'
import {
	Toolbar,
	ToolbarButton,
	ToolbarSeparator,
} from '@celados/glaze/toolbar'

export default function ToolbarBasic() {
	return (
		<Toolbar aria-label="Formatting">
			<ToolbarButton icon={IconUndo2} tooltip="Undo" shortcut="mod+z" />
			<ToolbarButton icon={IconRedo2} tooltip="Redo" shortcut="mod+shift+z" />
			<ToolbarSeparator />
			<ToggleGroup multiple aria-label="Style">
				<Toggle value="bold" icon={IconBold} aria-label="Bold" />
				<Toggle value="italic" icon={IconItalic} aria-label="Italic" />
				<Toggle value="underline" icon={IconUnderline} aria-label="Underline" />
			</ToggleGroup>
			<ToolbarSeparator />
			<ToggleGroup
				defaultValue={['left']}
				deselectable={false}
				aria-label="Alignment"
			>
				<Toggle value="left" icon={IconAlignLeft} aria-label="Align left" />
				<Toggle
					value="center"
					icon={IconAlignCenter}
					aria-label="Align center"
				/>
				<Toggle value="right" icon={IconAlignRight} aria-label="Align right" />
			</ToggleGroup>
			<ToolbarSeparator />
			<ToolbarButton icon={IconLink2} tooltip="Add link" shortcut="mod+k" />
		</Toolbar>
	)
}
