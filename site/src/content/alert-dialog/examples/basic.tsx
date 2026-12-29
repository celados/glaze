import {
	AlertDialog,
	AlertDialogBackdrop,
	AlertDialogClose,
	AlertDialogContent,
	AlertDialogDescription,
	AlertDialogTitle,
	AlertDialogTrigger,
} from '@celados/glaze/alert-dialog'
import { button } from '@celados/glaze/stylex/button'
import * as stylex from '@stylexjs/stylex'

const s = stylex.create({
	footer: { display: 'flex', justifyContent: 'flex-end', gap: 8 },
})

export default function AlertDialogBasic() {
	return (
		<AlertDialog>
			<AlertDialogTrigger
				render={(props) => (
					<button {...props} {...button({ variant: 'secondary' })}>
						Delete project
					</button>
				)}
			/>
			<AlertDialogBackdrop />
			<AlertDialogContent>
				<AlertDialogTitle>Delete this project?</AlertDialogTitle>
				<AlertDialogDescription>
					This deletes the project, its files and its history for everyone.
				</AlertDialogDescription>
				<div {...stylex.props(s.footer)}>
					<AlertDialogClose
						render={(props) => (
							<button {...props} {...button({ variant: 'ghost' })}>
								Cancel
							</button>
						)}
					/>
					<AlertDialogClose
						value="confirm"
						render={(props) => (
							<button {...props} {...button({ variant: 'destructive' })}>
								Delete
							</button>
						)}
					/>
				</div>
			</AlertDialogContent>
		</AlertDialog>
	)
}
