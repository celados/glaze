import {
	IconBold,
	IconItalic,
	IconLink2,
	IconUnderline,
} from '@celados/glaze/icons'
import { Toggle } from '@celados/glaze/toggle'
import {
	Toolbar,
	ToolbarButton,
	ToolbarSeparator,
} from '@celados/glaze/toolbar'

export default function ToolbarGhost() {
	return (
		<Toolbar variant="ghost" aria-label="Formatting">
			<Toggle icon={IconBold} aria-label="Bold" />
			<Toggle icon={IconItalic} aria-label="Italic" />
			<Toggle icon={IconUnderline} aria-label="Underline" />
			<ToolbarSeparator />
			<ToolbarButton icon={IconLink2} aria-label="Add link" />
		</Toolbar>
	)
}
