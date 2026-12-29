import {
	Popover,
	PopoverContent,
	PopoverDescription,
	PopoverTitle,
	PopoverTrigger,
} from '@celados/glaze/popover'
import { button } from '@celados/glaze/stylex/button'
import { colors } from '@celados/glaze/tokens.stylex'
import * as stylex from '@stylexjs/stylex'
import { createSignal } from 'solid-js'

const s = stylex.create({
	log: {
		flexBasis: '100%',
		textAlign: 'center',
		color: colors.mutedForeground,
	},
})

export default function PopoverControlled() {
	const [open, setOpen] = createSignal(false)
	const [last, setLast] = createSignal('Closed')
	return (
		<>
			<Popover
				open={open()}
				onOpenChange={(next, details) => {
					setOpen(next)
					setLast(`${next ? 'Opened' : 'Closed'} by ${details.reason}`)
				}}
			>
				<PopoverTrigger
					render={(props) => (
						<button {...props} {...button({ variant: 'secondary' })}>
							Status
						</button>
					)}
				/>
				<PopoverContent>
					<PopoverTitle>All systems normal</PopoverTitle>
					<PopoverDescription>Last checked a minute ago.</PopoverDescription>
				</PopoverContent>
			</Popover>
			<button
				type="button"
				{...button({ variant: 'ghost' })}
				onClick={() => setOpen(!open())}
			>
				Toggle from outside
			</button>
			<p {...stylex.props(s.log)}>{last()}</p>
		</>
	)
}
