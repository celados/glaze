import {
	Popover,
	PopoverClose,
	PopoverContent,
	PopoverDescription,
	PopoverTitle,
	PopoverTrigger,
} from '../../../../src/components/popover'

export const claim = '[data-slot]'

export function Fixture() {
	return (
		<>
			<Popover>
				<PopoverTrigger>Closed popover</PopoverTrigger>
				<PopoverContent>
					<PopoverTitle>Closed panel</PopoverTitle>
					<PopoverDescription>Rendered on open.</PopoverDescription>
				</PopoverContent>
			</Popover>
			<Popover>
				<PopoverTrigger
					render={(trigger) => (
						<button {...trigger} type="button">
							Render popover
						</button>
					)}
				/>
				<PopoverContent>
					<PopoverTitle>Render panel</PopoverTitle>
				</PopoverContent>
			</Popover>
			<Popover defaultOpen>
				<PopoverTrigger>Open popover</PopoverTrigger>
				<PopoverContent>
					<PopoverTitle>Open panel</PopoverTitle>
					<PopoverDescription>Rendered by the server.</PopoverDescription>
					<PopoverClose>Done</PopoverClose>
				</PopoverContent>
			</Popover>
		</>
	)
}
