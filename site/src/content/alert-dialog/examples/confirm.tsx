import {
	AlertDialog,
	AlertDialogBackdrop,
	AlertDialogClose,
	AlertDialogContent,
	AlertDialogDescription,
	AlertDialogTitle,
	createConfirm,
} from '@celados/glaze/alert-dialog'
import { button } from '@celados/glaze/stylex/button'
import { colors } from '@celados/glaze/tokens.stylex'
import * as stylex from '@stylexjs/stylex'
import { createSignal, For } from 'solid-js'

const s = stylex.create({
	footer: { display: 'flex', justifyContent: 'flex-end', gap: 8 },
	log: {
		flexBasis: '100%',
		textAlign: 'center',
		color: colors.mutedForeground,
	},
})

type Project = { name: string }
const projects: Project[] = [{ name: 'Acme' }, { name: 'Globex' }]

export default function AlertDialogConfirm() {
	const confirm = createConfirm<Project>()
	const [log, setLog] = createSignal('Nothing archived yet')
	return (
		<>
			<For each={projects}>
				{(project) => (
					<button
						type="button"
						{...button({ variant: 'secondary' })}
						onClick={async () => {
							const yes = await confirm(project)
							setLog(`${project.name}: ${yes ? 'archived' : 'kept'}`)
						}}
					>
						Archive {project.name}
					</button>
				)}
			</For>
			<p {...stylex.props(s.log)}>{log()}</p>
			<AlertDialog controller={confirm.controller}>
				<AlertDialogBackdrop />
				<AlertDialogContent<Project>>
					{(state) => (
						<>
							<AlertDialogTitle>
								Archive {state.payload?.name}?
							</AlertDialogTitle>
							<AlertDialogDescription>
								You can restore it from Archived.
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
										<button {...props} {...button()}>
											Archive
										</button>
									)}
								/>
							</div>
						</>
					)}
				</AlertDialogContent>
			</AlertDialog>
		</>
	)
}
