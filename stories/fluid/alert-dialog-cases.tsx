import * as stylex from '@stylexjs/stylex'
import { createSignal, For } from 'solid-js'

import {
	AlertDialog,
	AlertDialogBackdrop,
	AlertDialogClose,
	AlertDialogContent,
	AlertDialogDescription,
	AlertDialogTitle,
	AlertDialogTrigger,
	createConfirm,
} from '../../src/components/alert-dialog'
import { button } from '../../src/stylex/button'
import { Readout } from './input-story'

// Review states of the UI SDK AlertDialog
// (docs/ui-sdk-migration/components/alert-dialog.md). The e2e is
// tests/storybook/alert-dialog.spec.ts and
// tests/conformance/alert-dialog.contract.ts.

const styles = stylex.create({
	stage: { display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' },
	actions: { display: 'flex', justifyContent: 'flex-end', gap: 8 },
})

const secondary = () => button({ variant: 'secondary' })

function Answers(props: { confirm: string; pending?: () => Promise<void> }) {
	return (
		<div {...stylex.props(styles.actions)}>
			<AlertDialogClose
				render={(close) => (
					<button {...close} {...button({ variant: 'ghost' })}>
						Cancel
					</button>
				)}
			/>
			<AlertDialogClose
				value="confirm"
				action={props.pending}
				render={(close) => (
					<button {...close} {...button({ variant: 'destructive' })}>
						{props.confirm}
					</button>
				)}
			/>
		</div>
	)
}

/** A question with two answers; Cancel takes focus on open. */
export function AlertDialogBasic() {
	const [answer, setAnswer] = createSignal('none')
	return (
		<div {...stylex.props(styles.stage)}>
			<AlertDialog
				onOpenChange={(open, details) => {
					if (!open) setAnswer(details.returnValue ?? details.reason)
				}}
			>
				<AlertDialogTrigger
					render={(trigger) => (
						<button {...trigger} {...secondary()}>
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
					<Answers confirm="Delete" />
				</AlertDialogContent>
			</AlertDialog>
			<Readout name="answer" label="Answer">
				{answer()}
			</Readout>
		</div>
	)
}

/**
 * A Close part's `action` returning a Promise: the dialog stays open and the
 * answer pending until it settles.
 */
export function AlertDialogPending() {
	let release: (() => void) | undefined
	return (
		<div {...stylex.props(styles.stage)}>
			<AlertDialog pendingAnnouncement="Deleting">
				<AlertDialogTrigger
					render={(trigger) => (
						<button {...trigger} {...secondary()}>
							Delete file
						</button>
					)}
				/>
				<AlertDialogBackdrop />
				<AlertDialogContent>
					<AlertDialogTitle>Delete this file?</AlertDialogTitle>
					<Answers
						confirm="Delete"
						pending={() => new Promise<void>((done) => (release = done))}
					/>
				</AlertDialogContent>
			</AlertDialog>
			<button
				type="button"
				data-testid="release"
				onClick={() => release?.()}
				{...button({ variant: 'ghost' })}
			>
				Finish deleting
			</button>
		</div>
	)
}

type Project = { name: string }
const projects: Project[] = [{ name: 'Acme' }, { name: 'Globex' }]

/**
 * `createConfirm<Payload>()`: one alert dialog asks for every row; `await
 * confirm(payload)` resolves `true` for the `"confirm"` answer.
 */
export function AlertDialogConfirm() {
	const confirm = createConfirm<Project>()
	const [log, setLog] = createSignal('none')
	return (
		<div {...stylex.props(styles.stage)}>
			<For each={projects}>
				{(project) => (
					<button
						type="button"
						{...secondary()}
						onClick={async () => {
							const yes = await confirm(project)
							setLog(`${project.name}: ${yes ? 'archived' : 'kept'}`)
						}}
					>
						Archive {project.name}
					</button>
				)}
			</For>
			<Readout name="log">{log()}</Readout>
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
							<Answers confirm="Archive" />
						</>
					)}
				</AlertDialogContent>
			</AlertDialog>
		</div>
	)
}
