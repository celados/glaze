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

// Stands in for the request that does the work.
const leaveTeam = () => new Promise<void>((done) => setTimeout(done, 1500))

export default function AlertDialogPending() {
	return (
		<AlertDialog pendingAnnouncement="Leaving the team">
			<AlertDialogTrigger
				render={(props) => (
					<button {...props} {...button({ variant: 'secondary' })}>
						Leave team
					</button>
				)}
			/>
			<AlertDialogBackdrop />
			<AlertDialogContent>
				<AlertDialogTitle>Leave this team?</AlertDialogTitle>
				<AlertDialogDescription>
					You lose access to its projects until someone invites you back.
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
						action={leaveTeam}
						render={(props) => (
							<button {...props} {...button({ variant: 'destructive' })}>
								Leave
							</button>
						)}
					/>
				</div>
			</AlertDialogContent>
		</AlertDialog>
	)
}
