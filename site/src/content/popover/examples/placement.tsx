import {
	Popover,
	PopoverContent,
	PopoverDescription,
	PopoverTitle,
	PopoverTrigger,
} from '@celados/glaze/popover'
import { button } from '@celados/glaze/stylex/button'
import { For } from 'solid-js'

const sides = ['top', 'right', 'bottom', 'left'] as const

export default function PopoverPlacement() {
	return (
		<For each={sides}>
			{(side) => (
				<Popover>
					<PopoverTrigger
						render={(props) => (
							<button {...props} {...button({ variant: 'secondary' })}>
								{side}
							</button>
						)}
					/>
					<PopoverContent side={side}>
						<PopoverTitle>Delivery window</PopoverTitle>
						<PopoverDescription>
							Arrives Tuesday, 9 AM to noon.
						</PopoverDescription>
					</PopoverContent>
				</Popover>
			)}
		</For>
	)
}
