import {
	IconListFilter,
	IconSearch,
	IconSlidersHorizontal,
} from '@celados/glaze/icons'
import { button, buttonStyle } from '@celados/glaze/stylex/button'
import { Tooltip, TooltipContent, TooltipTrigger } from '@celados/glaze/tooltip'
import * as stylex from '@stylexjs/stylex'
import { For } from 'solid-js'

const s = stylex.create({
	toolbar: { display: 'flex', gap: 4 },
})

const tools = [
	{ label: 'Filter', Icon: IconListFilter },
	{ label: 'Columns', Icon: IconSlidersHorizontal },
	{ label: 'Search components', Icon: IconSearch },
]

export default function TooltipGroup() {
	return (
		<div role="toolbar" aria-label="Table" {...stylex.attrs(s.toolbar)}>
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
						<TooltipContent>{tool.label}</TooltipContent>
					</Tooltip>
				)}
			</For>
		</div>
	)
}
