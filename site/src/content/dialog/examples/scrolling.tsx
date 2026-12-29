import {
	Dialog,
	DialogBackdrop,
	DialogClose,
	DialogContent,
	DialogTitle,
	DialogTrigger,
} from '@celados/glaze/dialog'
import { button } from '@celados/glaze/stylex/button'
import * as stylex from '@stylexjs/stylex'
import { For } from 'solid-js'

const s = stylex.create({
	clause: { margin: 0 },
	footer: { display: 'flex', justifyContent: 'flex-end', gap: 8 },
})

const clauses = Array.from(
	{ length: 12 },
	(_, i) =>
		`${i + 1}. You are responsible for the content you upload and for keeping your password safe.`,
)

export default function DialogScrolling() {
	return (
		<Dialog>
			<DialogTrigger
				render={(props) => (
					<button {...props} {...button({ variant: 'secondary' })}>
						Terms of service
					</button>
				)}
			/>
			<DialogBackdrop />
			<DialogContent initialFocus="content">
				<DialogTitle>Terms of service</DialogTitle>
				<For each={clauses}>
					{(clause) => <p {...stylex.props(s.clause)}>{clause}</p>}
				</For>
				<div {...stylex.props(s.footer)}>
					<DialogClose
						render={(props) => (
							<button {...props} {...button({ variant: 'ghost' })}>
								Decline
							</button>
						)}
					/>
					<DialogClose
						value="accept"
						render={(props) => (
							<button {...props} {...button()}>
								Accept
							</button>
						)}
					/>
				</div>
			</DialogContent>
		</Dialog>
	)
}
