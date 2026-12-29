import { button } from '@celados/glaze/stylex/button'
import { font } from '@celados/glaze/tokens.stylex'
import { Tooltip, TooltipContent, TooltipTrigger } from '@celados/glaze/tooltip'
import * as stylex from '@stylexjs/stylex'

const s = stylex.create({
	stack: { display: 'flex', flexDirection: 'column' },
	title: { fontVariationSettings: font.semibold },
	detail: { opacity: 0.7 },
})

export default function TooltipRich() {
	return (
		<Tooltip>
			<TooltipTrigger
				render={(props) => (
					<button {...props} {...button()}>
						Save
					</button>
				)}
			/>
			<TooltipContent>
				<span {...stylex.props(s.stack)}>
					<span {...stylex.props(s.title)}>Save changes</span>
					<span {...stylex.props(s.detail)}>
						Updates the draft on every device
					</span>
				</span>
			</TooltipContent>
		</Tooltip>
	)
}
