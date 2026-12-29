import {
	Dialog,
	DialogBackdrop,
	DialogClose,
	DialogContent,
	DialogDescription,
	DialogTitle,
	DialogTrigger,
} from '@celados/glaze/dialog'
import { button } from '@celados/glaze/stylex/button'
import * as stylex from '@stylexjs/stylex'
import { For } from 'solid-js'

const s = stylex.create({
	footer: { display: 'flex', justifyContent: 'flex-end' },
})

const widths = [
	{
		width: 'sm',
		label: 'Small',
		text: '400px: a confirmation, 1 field, a short message.',
	},
	{
		width: 'lg',
		label: 'Large',
		text: '540px: a short form, or a longer confirmation.',
	},
	{
		width: 'xl',
		label: 'Extra large',
		text: '880px: 2 columns, a table, or a sidebar beside a panel.',
	},
] as const

export default function DialogWidths() {
	return (
		<For each={widths}>
			{(item) => (
				<Dialog>
					<DialogTrigger
						render={(props) => (
							<button {...props} {...button({ variant: 'secondary' })}>
								{item.label}
							</button>
						)}
					/>
					<DialogBackdrop />
					<DialogContent width={item.width}>
						<DialogTitle>{item.label} dialog</DialogTitle>
						<DialogDescription>{item.text}</DialogDescription>
						<div {...stylex.props(s.footer)}>
							<DialogClose
								render={(props) => (
									<button {...props} {...button({ variant: 'ghost' })}>
										Close
									</button>
								)}
							/>
						</div>
					</DialogContent>
				</Dialog>
			)}
		</For>
	)
}
