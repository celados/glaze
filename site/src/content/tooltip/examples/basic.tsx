import { button } from '@celados/glaze/stylex/button'
import { Tooltip, TooltipContent, TooltipTrigger } from '@celados/glaze/tooltip'

export default function TooltipBasic() {
	return (
		<Tooltip>
			<TooltipTrigger
				render={(props) => (
					<button {...props} {...button()}>
						Hover me
					</button>
				)}
			/>
			<TooltipContent>Save your changes</TooltipContent>
		</Tooltip>
	)
}
