import {
	Tooltip,
	TooltipContent,
	TooltipTrigger,
} from '../../../../src/components/tooltip'

export const claim = '[data-slot]'

export function Fixture() {
	return (
		<>
			<Tooltip shortcut="mod+s">
				<TooltipTrigger>Save fixture</TooltipTrigger>
				<TooltipContent>Save the fixture</TooltipContent>
			</Tooltip>
			<Tooltip>
				<TooltipTrigger
					render={(trigger) => (
						<button {...trigger} type="button">
							Render tooltip fixture
						</button>
					)}
				/>
				<TooltipContent>Render tooltip text</TooltipContent>
			</Tooltip>
		</>
	)
}
