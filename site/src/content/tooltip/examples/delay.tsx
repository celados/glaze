import { button } from '@celados/glaze/stylex/button'
import { Tooltip, TooltipContent, TooltipTrigger } from '@celados/glaze/tooltip'
import * as stylex from '@stylexjs/stylex'

const s = stylex.create({ row: { display: 'flex', gap: 12 } })

export default function TooltipDelay() {
	return (
		<div {...stylex.props(s.row)}>
			<Tooltip delay={0}>
				<TooltipTrigger
					render={(props) => (
						<button {...props} {...button({ variant: 'secondary' })}>
							No delay
						</button>
					)}
				/>
				<TooltipContent>Instant</TooltipContent>
			</Tooltip>
			<Tooltip delay={500}>
				<TooltipTrigger
					render={(props) => (
						<button {...props} {...button({ variant: 'secondary' })}>
							500ms delay
						</button>
					)}
				/>
				<TooltipContent>Slow</TooltipContent>
			</Tooltip>
		</div>
	)
}
