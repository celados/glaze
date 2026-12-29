import { button } from '@celados/glaze/stylex/button'
import { Tooltip, TooltipContent, TooltipTrigger } from '@celados/glaze/tooltip'
import * as stylex from '@stylexjs/stylex'

const s = stylex.create({ row: { display: 'flex', gap: 16 } })

export default function TooltipShortcut() {
	return (
		<div {...stylex.props(s.row)}>
			<Tooltip shortcut="mod+s">
				<TooltipTrigger
					render={(props) => (
						<button {...props} {...button()}>
							Save
						</button>
					)}
				/>
				<TooltipContent>Save</TooltipContent>
			</Tooltip>
			<Tooltip shortcut="Escape">
				<TooltipTrigger
					render={(props) => (
						<button {...props} {...button({ variant: 'secondary' })}>
							Close
						</button>
					)}
				/>
				<TooltipContent>Close</TooltipContent>
			</Tooltip>
		</div>
	)
}
