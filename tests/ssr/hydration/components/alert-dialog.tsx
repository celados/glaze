import {
	AlertDialog,
	AlertDialogClose,
	AlertDialogContent,
	AlertDialogDescription,
	AlertDialogTitle,
	AlertDialogTrigger,
} from '../../../../src/components/alert-dialog'

export const claim = '[data-slot]'

// Closed only: an alert dialog is always modal, and an open one would make
// the shared page inert for every other fixture.
export function Fixture() {
	return (
		<AlertDialog>
			<AlertDialogTrigger>Delete fixture</AlertDialogTrigger>
			<AlertDialogContent>
				<AlertDialogTitle>Delete the fixture?</AlertDialogTitle>
				<AlertDialogDescription>It cannot be undone.</AlertDialogDescription>
				<AlertDialogClose>Cancel</AlertDialogClose>
				<AlertDialogClose value="confirm">Delete</AlertDialogClose>
			</AlertDialogContent>
		</AlertDialog>
	)
}
