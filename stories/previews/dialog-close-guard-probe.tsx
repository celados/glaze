import * as stylex from '@stylexjs/stylex'
import { createSignal, Show } from 'solid-js'

import {
	Dialog,
	DialogBackdrop,
	DialogClose,
	DialogContent,
	DialogDescription,
	DialogTitle,
	DialogTrigger,
} from '../../src/components/dialog'
import { IconCheck, IconX } from '../../src/components/icons'
import { button, buttonStyle } from '../../src/stylex/button'

// The development guard of DialogContent (src/components/dialog.tsx): a second
// ✕ in a dialog's own body warns, other closes do not
// (tests/storybook/dialog-close-guard.spec.ts). Each trigger opens one case.

const s = stylex.create({
	row: {
		display: 'flex',
		flexWrap: 'wrap',
		alignItems: 'center',
		justifyContent: 'center',
		gap: 12,
	},
	actions: { display: 'flex', justifyContent: 'flex-end', gap: 8 },
})

function Trigger(props: { name: string; label: string }) {
	return (
		<DialogTrigger
			render={(trigger) => (
				<button
					{...trigger}
					data-case={props.name}
					{...button({ variant: 'secondary' })}
				>
					{props.label}
				</button>
			)}
		/>
	)
}

/** An icon-only DialogClose with the given accessible name. */
function IconClose(props: { name: string; icon?: 'x' | 'check' }) {
	return (
		<DialogClose
			render={(close) => (
				<button
					{...close}
					aria-label={props.name}
					{...button({ variant: 'ghost', iconOnly: true })}
				>
					{props.icon === 'check' ? (
						<IconCheck aria-hidden="true" {...buttonStyle().icon()} />
					) : (
						<IconX aria-hidden="true" {...buttonStyle().icon()} />
					)}
				</button>
			)}
		/>
	)
}

export function DialogCloseGuardProbe() {
	const [step, setStep] = createSignal(false)
	return (
		<div {...stylex.props(s.row)}>
			{/* A second ✕ named as the built-in one: warns. */}
			<Dialog>
				<Trigger name="duplicate" label="Second ✕" />
				<DialogBackdrop />
				<DialogContent>
					<DialogTitle>Second ✕</DialogTitle>
					<DialogDescription>The body draws its own ✕ too.</DialogDescription>
					<IconClose name="Close" />
				</DialogContent>
			</Dialog>
			{/* An icon-only close for another action: silent. */}
			<Dialog>
				<Trigger name="save-close" label="Save and close" />
				<DialogBackdrop />
				<DialogContent>
					<DialogTitle>Save and close</DialogTitle>
					<DialogDescription>An icon-only close that saves.</DialogDescription>
					<div {...stylex.props(s.actions)}>
						<IconClose name="Save and close" icon="check" />
					</div>
				</DialogContent>
			</Dialog>
			{/* A dialog opened from another: each keeps its own ✕, silent. */}
			<Dialog>
				<Trigger name="nested" label="Nested" />
				<DialogBackdrop />
				<DialogContent>
					<DialogTitle>Parent</DialogTitle>
					<DialogDescription>Opens a second dialog.</DialogDescription>
					<Dialog>
						<Trigger name="nested-child" label="Open child" />
						<DialogBackdrop />
						<DialogContent>
							<DialogTitle>Child</DialogTitle>
							<DialogDescription>Its ✕ is its own.</DialogDescription>
						</DialogContent>
					</Dialog>
				</DialogContent>
			</Dialog>
			{/* A ✕ the body mounts after opening: warns when it appears. */}
			<Dialog onOpenChange={(open) => open || setStep(false)}>
				<Trigger name="late" label="Late ✕" />
				<DialogBackdrop />
				<DialogContent>
					<DialogTitle>Late ✕</DialogTitle>
					<DialogDescription>The next step adds a ✕.</DialogDescription>
					<Show
						when={step()}
						fallback={
							<button type="button" {...button()} onClick={() => setStep(true)}>
								Next
							</button>
						}
					>
						<IconClose name="Close" />
					</Show>
				</DialogContent>
			</Dialog>
		</div>
	)
}
