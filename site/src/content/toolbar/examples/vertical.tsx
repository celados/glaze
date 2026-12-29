import {
	IconEraser,
	IconMousePointer2,
	IconPencil,
	IconSquare,
	IconType,
} from '@celados/glaze/icons'
import { Toggle, ToggleGroup } from '@celados/glaze/toggle'
import {
	Toolbar,
	ToolbarButton,
	ToolbarSeparator,
} from '@celados/glaze/toolbar'
import { createSignal } from 'solid-js'

export default function ToolbarVertical() {
	const [tool, setTool] = createSignal('select')
	return (
		<Toolbar aria-label="Tools" orientation="vertical">
			<ToggleGroup
				value={[tool()]}
				onValueChange={([next]) => next && setTool(next)}
				deselectable={false}
				orientation="vertical"
				aria-label="Tool"
			>
				<Toggle value="select" icon={IconMousePointer2} aria-label="Select" />
				<Toggle value="draw" icon={IconPencil} aria-label="Draw" />
				<Toggle value="shape" icon={IconSquare} aria-label="Shape" />
				<Toggle value="text" icon={IconType} aria-label="Text" />
			</ToggleGroup>
			<ToolbarSeparator />
			<ToolbarButton icon={IconEraser} aria-label="Clear canvas" />
		</Toolbar>
	)
}
