import {
	Popover,
	PopoverContent,
	PopoverDescription,
	PopoverTitle,
	PopoverTrigger,
} from '@celados/glaze/popover'
import { button } from '@celados/glaze/stylex/button'

export default function PopoverHover() {
	return (
		<Popover openOnHover delay={200} closeDelay={150}>
			<PopoverTrigger
				render={(props) => (
					<button {...props} {...button({ variant: 'ghost' })}>
						Shipping
					</button>
				)}
			/>
			<PopoverContent>
				<PopoverTitle>Free over $50</PopoverTitle>
				<PopoverDescription>
					Orders under $50 ship for $4.90. <a href="#rates">See all rates</a>
				</PopoverDescription>
			</PopoverContent>
		</Popover>
	)
}
