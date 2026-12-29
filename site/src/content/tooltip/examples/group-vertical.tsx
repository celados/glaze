import {
	IconMousePointer2,
	IconPencil,
	IconSquare,
	IconType,
} from '@celados/glaze/icons'
import { button, buttonStyle } from '@celados/glaze/stylex/button'
import { Tooltip, TooltipContent, TooltipTrigger } from '@celados/glaze/tooltip'
import * as stylex from '@stylexjs/stylex'
import { For } from 'solid-js'

const s = stylex.create({
	toolbar: { display: 'flex', flexDirection: 'column', gap: 4 },
})

const tools = [
	{ label: 'Select', Icon: IconMousePointer2 },
	{ label: 'Draw', Icon: IconPencil },
	{ label: 'Rectangle', Icon: IconSquare },
	{ label: 'Text', Icon: IconType },
]

export default function TooltipGroupVertical() {
	return (
		<div
			role="toolbar"
			aria-label="Tools"
			aria-orientation="vertical"
			{...stylex.attrs(s.toolbar)}
		>
			<For each={tools}>
				{(tool) => (
					<Tooltip>
						<TooltipTrigger
							render={(props) => (
								<button
									{...props}
									{...button({ variant: 'ghost', iconOnly: true })}
								>
									<tool.Icon {...buttonStyle().icon()} />
								</button>
							)}
						/>
						<TooltipContent side="right">{tool.label}</TooltipContent>
					</Tooltip>
				)}
			</For>
		</div>
	)
}
