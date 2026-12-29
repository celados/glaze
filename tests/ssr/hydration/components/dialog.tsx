import {
	Dialog,
	DialogClose,
	DialogContent,
	DialogTitle,
	DialogTrigger,
} from '../../../../src/components/dialog'

export const claim = '[data-slot]'

// Closed only: a second popup open by default on the shared page has the
// open Popover's server nodes replaced (backlog, "open by default"), and a
// modal one would make the page inert for every other fixture.
export function Fixture() {
	return (
		<>
			<Dialog>
				<DialogTrigger>Closed dialog</DialogTrigger>
				<DialogContent>
					<DialogTitle>Closed dialog panel</DialogTitle>
					<DialogClose>Done</DialogClose>
				</DialogContent>
			</Dialog>
			<Dialog>
				<DialogTrigger
					render={(trigger) => (
						<button {...trigger} type="button">
							Render dialog
						</button>
					)}
				/>
				<DialogContent>
					<DialogTitle>Render dialog panel</DialogTitle>
				</DialogContent>
			</Dialog>
		</>
	)
}
