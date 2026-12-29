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

const s = stylex.create({
	footer: { display: 'flex', justifyContent: 'flex-end', gap: 8 },
})

export default function DialogBasic() {
	return (
		<Dialog>
			<DialogTrigger
				render={(props) => (
					<button {...props} {...button({ variant: 'tertiary' })}>
						Open dialog
					</button>
				)}
			/>
			<DialogBackdrop />
			<DialogContent>
				<DialogTitle>Create teamspace</DialogTitle>
				<DialogDescription>
					Add a new teamspace to organize your projects and collaborate with
					your team.
				</DialogDescription>
				<div {...stylex.attrs(s.footer)}>
					<DialogClose
						render={(props) => (
							<button {...props} {...button({ variant: 'ghost' })}>
								Cancel
							</button>
						)}
					/>
					<DialogClose
						value="create"
						render={(props) => (
							<button {...props} {...button()}>
								Create
							</button>
						)}
					/>
				</div>
			</DialogContent>
		</Dialog>
	)
}
