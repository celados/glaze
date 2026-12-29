import {
	Dialog,
	DialogBackdrop,
	DialogClose,
	DialogContent,
	DialogTitle,
	DialogTrigger,
} from '@celados/glaze/dialog'
import { button } from '@celados/glaze/stylex/button'
import { input } from '@celados/glaze/stylex/input'
import { colors } from '@celados/glaze/tokens.stylex'
import * as stylex from '@stylexjs/stylex'
import { createSignal } from 'solid-js'

const s = stylex.create({
	footer: { display: 'flex', justifyContent: 'flex-end', gap: 8 },
	log: {
		flexBasis: '100%',
		textAlign: 'center',
		color: colors.mutedForeground,
	},
})

export default function DialogControlled() {
	const [open, setOpen] = createSignal(false)
	const [last, setLast] = createSignal('Not opened yet')
	return (
		<>
			<Dialog
				open={open()}
				onOpenChange={(next, details) => {
					setOpen(next)
					if (!next)
						setLast(
							`Closed by ${details.reason}: ${details.returnValue ?? '—'}`,
						)
				}}
			>
				<DialogTrigger
					render={(props) => (
						<button {...props} {...button({ variant: 'secondary' })}>
							Rename
						</button>
					)}
				/>
				<DialogBackdrop />
				<DialogContent>
					<DialogTitle>Rename file</DialogTitle>
					<input aria-label="New name" value="Q3 report" {...input()} />
					<div {...stylex.props(s.footer)}>
						<DialogClose
							render={(props) => (
								<button {...props} {...button({ variant: 'ghost' })}>
									Cancel
								</button>
							)}
						/>
						<DialogClose
							value="rename"
							render={(props) => (
								<button {...props} {...button()}>
									Rename
								</button>
							)}
						/>
					</div>
				</DialogContent>
			</Dialog>
			<p {...stylex.props(s.log)}>{last()}</p>
		</>
	)
}
