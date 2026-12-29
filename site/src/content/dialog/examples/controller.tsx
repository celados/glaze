import {
	createDialogController,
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
	footer: { display: 'flex', justifyContent: 'flex-end', gap: 8 },
})

type Project = { name: string; files: number }
const projects: Project[] = [
	{ name: 'Launch plan', files: 12 },
	{ name: 'Budget', files: 3 },
]

export default function DialogController() {
	const dialog = createDialogController<Project, string>()
	return (
		<>
			<For each={projects}>
				{(project) => (
					<DialogTrigger
						controller={dialog}
						payload={project}
						render={(props) => (
							<button {...props} {...button({ variant: 'secondary' })}>
								Open {project.name}
							</button>
						)}
					/>
				)}
			</For>
			<Dialog controller={dialog}>
				<DialogBackdrop />
				<DialogContent<Project>>
					{(state) => (
						<>
							<DialogTitle>{state.payload?.name}</DialogTitle>
							<DialogDescription>
								{state.payload?.files} files, shared with your team.
							</DialogDescription>
							<div {...stylex.props(s.footer)}>
								<DialogClose
									render={(props) => (
										<button {...props} {...button({ variant: 'ghost' })}>
											Close
										</button>
									)}
								/>
							</div>
						</>
					)}
				</DialogContent>
			</Dialog>
		</>
	)
}
