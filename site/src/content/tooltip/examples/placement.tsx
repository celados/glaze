import { button } from '@celados/glaze/stylex/button'
import { Tooltip, TooltipContent, TooltipTrigger } from '@celados/glaze/tooltip'
import * as stylex from '@stylexjs/stylex'
import { For } from 'solid-js'

const s = stylex.create({ row: { display: 'flex', gap: 12 } })

const sides = [
	{ side: 'top', label: 'Top' },
	{ side: 'right', label: 'Right' },
	{ side: 'bottom', label: 'Bottom' },
	{ side: 'left', label: 'Left' },
] as const

export default function TooltipPlacement() {
	return (
		<div {...stylex.props(s.row)}>
			<For each={sides}>
				{(item) => (
					<Tooltip>
						<TooltipTrigger
							render={(props) => (
								<button {...props} {...button({ variant: 'secondary' })}>
									{item.label}
								</button>
							)}
						/>
						<TooltipContent side={item.side}>{item.label}</TooltipContent>
					</Tooltip>
				)}
			</For>
		</div>
	)
}
