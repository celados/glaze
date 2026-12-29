import * as stylex from '@stylexjs/stylex'
import { createSignal, For } from 'solid-js'

import {
	createDialogController,
	Dialog,
	DialogBackdrop,
	DialogClose,
	DialogContent,
	DialogDescription,
	DialogTitle,
	DialogTrigger,
} from '../../src/components/dialog'
import {
	Menu,
	MenuContent,
	MenuItem,
	MenuTrigger,
} from '../../src/components/menu'
import {
	Popover,
	PopoverContent,
	PopoverTitle,
	PopoverTrigger,
} from '../../src/components/popover'
import {
	Select,
	SelectContent,
	SelectTrigger,
} from '../../src/components/select'
import { button } from '../../src/stylex/button'
import { input } from '../../src/stylex/input'
import { Readout } from './input-story'

// Review states of the UI SDK Dialog (docs/ui-sdk-migration/components/dialog.md).
// The e2e is tests/storybook/dialog.spec.ts and
// tests/conformance/dialog.contract.ts.

const styles = stylex.create({
	stage: { display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' },
	actions: { display: 'flex', justifyContent: 'flex-end', gap: 8 },
	paragraph: { margin: 0 },
})

const secondary = () => button({ variant: 'secondary' })
const primary = () => button({ variant: 'primary' })
const ghost = () => button({ variant: 'ghost' })

function Trigger(props: { label: string }) {
	return (
		<DialogTrigger
			render={(trigger) => (
				<button {...trigger} {...secondary()}>
					{props.label}
				</button>
			)}
		/>
	)
}

function Actions(props: { done?: string; cancel?: string }) {
	return (
		<div {...stylex.attrs(styles.actions)}>
			<DialogClose
				render={(close) => (
					<button {...close} {...ghost()}>
						{props.cancel ?? 'Cancel'}
					</button>
				)}
			/>
			<DialogClose
				value="done"
				render={(close) => (
					<button {...close} {...primary()}>
						{props.done ?? 'Done'}
					</button>
				)}
			/>
		</div>
	)
}

/** The basic dialog: a modal panel with a scrim, a field and two answers. */
export function DialogBasic() {
	return (
		<Dialog>
			<Trigger label="Share" />
			<DialogBackdrop />
			<DialogContent>
				<DialogTitle>Share this file</DialogTitle>
				<DialogDescription>Anyone with the link can view it.</DialogDescription>
				<input
					aria-label="Link"
					value="https://glaze.dev/f/3k9"
					readonly
					{...input()}
				/>
				<Actions />
			</DialogContent>
		</Dialog>
	)
}

/**
 * `closeButton={false}`: no ✕, for content with its own way out (its answers,
 * Escape, an outside press).
 */
export function DialogNoCloseButton() {
	return (
		<Dialog>
			<Trigger label="Share" />
			<DialogBackdrop />
			<DialogContent closeButton={false}>
				<DialogTitle>Share this file</DialogTitle>
				<DialogDescription>Anyone with the link can view it.</DialogDescription>
				<Actions />
			</DialogContent>
		</Dialog>
	)
}

export type Width = 'sm' | 'lg' | 'xl'

/** `width`: 400, 540 or 880px. */
export function DialogWidths(props: { width: Width }) {
	return (
		<Dialog>
			<Trigger label="Open" />
			<DialogBackdrop />
			<DialogContent width={props.width}>
				<DialogTitle>A {props.width} dialog</DialogTitle>
				<DialogDescription>
					The panel keeps 16px from the viewport's edges on a narrow screen.
				</DialogDescription>
				<Actions />
			</DialogContent>
		</Dialog>
	)
}

/** `modal={false}`: no scrim, the page stays usable, Tab can leave. */
export function DialogNonModal() {
	return (
		<div {...stylex.attrs(styles.stage)}>
			<Dialog modal={false}>
				<Trigger label="Notes" />
				<DialogContent>
					<DialogTitle>Notes</DialogTitle>
					<textarea aria-label="Note" {...input()} />
					<Actions />
				</DialogContent>
			</Dialog>
			<button type="button" {...secondary()}>
				Beside
			</button>
		</div>
	)
}

/**
 * `dismissible={false}`: Escape and an outside press are refused and reported;
 * only the answers close it.
 */
export function DialogNoDismiss() {
	const [refused, setRefused] = createSignal('none')
	return (
		<div {...stylex.attrs(styles.stage)}>
			<Dialog
				dismissible={false}
				onDismissAttempt={(details) => setRefused(details.reason)}
			>
				<Trigger label="Edit profile" />
				<DialogBackdrop />
				<DialogContent>
					<DialogTitle>Edit profile</DialogTitle>
					<input aria-label="Name" value="Hollis" {...input()} />
					<Actions done="Save" />
				</DialogContent>
			</Dialog>
			<Readout name="refused">Refused: {refused()}</Readout>
		</div>
	)
}

/** `open` / `onOpenChange(open, details)` with the reason and return value. */
export function DialogControlled() {
	const [open, setOpen] = createSignal(false)
	const [last, setLast] = createSignal('none')
	return (
		<div {...stylex.attrs(styles.stage)}>
			<Dialog
				open={open()}
				onOpenChange={(next, details) => {
					setOpen(next)
					setLast(
						`${next ? 'open' : 'closed'} by ${details.reason}${details.returnValue ? ` (${details.returnValue})` : ''}`,
					)
				}}
			>
				<Trigger label="Rename" />
				<DialogBackdrop />
				<DialogContent>
					<DialogTitle>Rename</DialogTitle>
					<input aria-label="New name" {...input()} />
					<Actions done="Rename" />
				</DialogContent>
			</Dialog>
			<button
				type="button"
				data-testid="toggle-open"
				onClick={() => setOpen(!open())}
				{...ghost()}
			>
				Toggle from outside
			</button>
			<Readout name="last">{last()}</Readout>
		</div>
	)
}

type Row = { id: number; name: string }
const rows: Row[] = [
	{ id: 1, name: 'Launch plan' },
	{ id: 2, name: 'Budget' },
]

/**
 * `createDialogController()`: one dialog for many rows (each trigger passes its
 * row as a `payload`), and `open()` resolving with the answer.
 */
export function DialogController() {
	const dialog = createDialogController<Row, string>()
	const [answer, setAnswer] = createSignal('none')
	return (
		<div {...stylex.attrs(styles.stage)}>
			<For each={rows}>
				{(row) => (
					<DialogTrigger
						controller={dialog}
						payload={row}
						render={(trigger) => (
							<button {...trigger} {...secondary()}>
								Delete {row.name}
							</button>
						)}
					/>
				)}
			</For>
			<button
				type="button"
				{...ghost()}
				onClick={async () => {
					const result = await dialog.open({ payload: rows[0] })
					setAnswer(`${result.reason}: ${result.returnValue ?? 'none'}`)
				}}
			>
				Open from code
			</button>
			<Readout name="answer" label="Answer">
				{answer()}
			</Readout>
			<Dialog controller={dialog}>
				<DialogBackdrop />
				<DialogContent<Row>>
					{(state) => (
						<>
							<DialogTitle>Delete {state.payload?.name}?</DialogTitle>
							<Actions done="Delete" />
						</>
					)}
				</DialogContent>
			</Dialog>
		</div>
	)
}

/** A dialog opened from inside another: Escape closes the top one. */
export function DialogNested() {
	return (
		<Dialog>
			<Trigger label="Settings" />
			<DialogBackdrop />
			<DialogContent>
				<DialogTitle>Settings</DialogTitle>
				<Dialog>
					<DialogTrigger
						render={(trigger) => (
							<button {...trigger} {...secondary()}>
								Advanced
							</button>
						)}
					/>
					<DialogBackdrop />
					<DialogContent>
						<DialogTitle>Advanced settings</DialogTitle>
						<Actions />
					</DialogContent>
				</Dialog>
				<Actions />
			</DialogContent>
		</Dialog>
	)
}

/**
 * A Menu, a Popover and a Select opened inside a modal dialog: each can be used
 * and leaves the dialog open.
 */
export function DialogNestedOverlays() {
	const [picked, setPicked] = createSignal('none')
	return (
		<Dialog>
			<Trigger label="Compose" />
			<DialogBackdrop />
			<DialogContent width="lg">
				<DialogTitle>Compose</DialogTitle>
				<div {...stylex.attrs(styles.stage)}>
					<Menu onAction={(value) => setPicked(value)}>
						<MenuTrigger
							render={(trigger) => (
								<button {...trigger} {...secondary()}>
									Insert
								</button>
							)}
						/>
						<MenuContent>
							<MenuItem value="image" label="Image" />
							<MenuItem value="table" label="Table" />
						</MenuContent>
					</Menu>
					<Popover>
						<PopoverTrigger
							render={(trigger) => (
								<button {...trigger} {...secondary()}>
									Format
								</button>
							)}
						/>
						<PopoverContent>
							<PopoverTitle>Format</PopoverTitle>
							<input aria-label="Font size" value="13" {...input()} />
						</PopoverContent>
					</Popover>
					<Select items={['Draft', 'Final']} defaultValue="Draft">
						<SelectTrigger aria-label="Status" />
						<SelectContent />
					</Select>
				</div>
				<Readout name="picked" label="Picked">
					{picked()}
				</Readout>
				<Actions />
			</DialogContent>
		</Dialog>
	)
}

const terms = Array.from(
	{ length: 14 },
	(_, i) =>
		`Clause ${i + 1}. You are responsible for the content you upload and for keeping your password safe; tell us right away if someone else has used your account.`,
)

/** More content than fits: the body scrolls inside the panel. */
export function DialogScrollable() {
	return (
		<Dialog>
			<Trigger label="Terms" />
			<DialogBackdrop />
			<DialogContent initialFocus="content">
				<DialogTitle>Terms of service</DialogTitle>
				<For each={terms}>
					{(clause) => <p {...stylex.attrs(styles.paragraph)}>{clause}</p>}
				</For>
				<Actions done="Accept" cancel="Decline" />
			</DialogContent>
		</Dialog>
	)
}

export type Presentation = 'dialog' | 'sheet' | 'auto'

/** `presentation`: a centered dialog, a sheet from the bottom, or `auto`. */
export function DialogPresentation(props: { presentation: Presentation }) {
	return (
		<Dialog presentation={props.presentation}>
			<Trigger label="Add reminder" />
			<DialogContent>
				<DialogTitle>New reminder</DialogTitle>
				<input aria-label="Remind me to" {...input()} />
				<Actions done="Add" />
			</DialogContent>
		</Dialog>
	)
}

/** Native attributes and handlers on the trigger and the panel. */
export function DialogNative() {
	const [keys, setKeys] = createSignal(0)
	return (
		<div {...stylex.attrs(styles.stage)}>
			<Dialog>
				<DialogTrigger
					data-probe="trigger"
					render={(trigger) => (
						<button {...trigger} {...secondary()}>
							Native
						</button>
					)}
				/>
				<DialogBackdrop data-probe="backdrop" />
				<DialogContent
					id="native-dialog"
					data-probe="content"
					style={{ 'border-top': '3px solid red' }}
					onKeyDown={() => setKeys(keys() + 1)}
				>
					<DialogTitle>Native</DialogTitle>
					<Actions />
				</DialogContent>
			</Dialog>
			<Readout name="keys">{keys()}</Readout>
		</div>
	)
}
