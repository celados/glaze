import { button } from '@celados/glaze/stylex/button'
import { toSolid } from '@celados/glaze/stylex/compose'
import { dialogStyle, dialogStyleList } from '@celados/glaze/stylex/dialog'
import * as stylex from '@stylexjs/stylex'
import {
	AlertDialog,
	AlertDialogBackdrop,
	AlertDialogClose,
	AlertDialogContent,
	AlertDialogDescription,
	AlertDialogTitle,
	AlertDialogTrigger,
} from '@ui-sdk/solid/alert-dialog'

import {
	AlertDialog as GlazeAlertDialog,
	AlertDialogBackdrop as GlazeAlertDialogBackdrop,
	AlertDialogClose as GlazeAlertDialogClose,
	AlertDialogContent as GlazeAlertDialogContent,
	AlertDialogDescription as GlazeAlertDialogDescription,
	AlertDialogTitle as GlazeAlertDialogTitle,
	AlertDialogTrigger as GlazeAlertDialogTrigger,
} from '../../src/components/alert-dialog'
import { size } from '../../src/styles/tokens.stylex'

// "Composed from the layers": an alert dialog from the public layers only,
// UI SDK's parts (`primitives/alert-dialog`) and Dialog's look
// (`stylex/dialog`; a short question needs no scrolling body, so the panel
// takes `body()` too), beside the pre-bound one.
// tests/storybook/alert-dialog.spec.ts checks that both behave alike.

const s = stylex.create({
	row: { display: 'flex', gap: size.gap, padding: 16 },
	actions: { display: 'flex', justifyContent: 'flex-end', gap: 8 },
})

function Answers(props: { Close: typeof AlertDialogClose }) {
	return (
		<div {...toSolid(stylex.props(s.actions))}>
			<props.Close
				render={(close) => (
					<button {...close} {...button({ variant: 'ghost' })}>
						Cancel
					</button>
				)}
			/>
			<props.Close
				value="confirm"
				render={(close) => (
					<button {...close} {...button({ variant: 'destructive' })}>
						Remove
					</button>
				)}
			/>
		</div>
	)
}

function ComposedAlertDialog() {
	const d = dialogStyle()
	const list = dialogStyleList()
	return (
		<AlertDialog>
			<AlertDialogTrigger
				render={(trigger) => (
					<button {...trigger} {...button({ variant: 'secondary' })}>
						Composed
					</button>
				)}
			/>
			<AlertDialogBackdrop {...d.backdrop()} />
			<AlertDialogContent {...d.content(list.body)}>
				<AlertDialogTitle {...d.title()}>Remove Composed?</AlertDialogTitle>
				<AlertDialogDescription {...d.description()}>
					It leaves the list.
				</AlertDialogDescription>
				<Answers Close={AlertDialogClose} />
			</AlertDialogContent>
		</AlertDialog>
	)
}

function PreBoundAlertDialog() {
	return (
		<GlazeAlertDialog>
			<GlazeAlertDialogTrigger
				render={(trigger) => (
					<button {...trigger} {...button({ variant: 'secondary' })}>
						Pre-bound
					</button>
				)}
			/>
			<GlazeAlertDialogBackdrop />
			<GlazeAlertDialogContent>
				<GlazeAlertDialogTitle>Remove Pre-bound?</GlazeAlertDialogTitle>
				<GlazeAlertDialogDescription>
					It leaves the list.
				</GlazeAlertDialogDescription>
				<Answers Close={GlazeAlertDialogClose} />
			</GlazeAlertDialogContent>
		</GlazeAlertDialog>
	)
}

export function AlertDialogComposed() {
	return (
		<div {...toSolid(stylex.props(s.row))}>
			<ComposedAlertDialog />
			<PreBoundAlertDialog />
		</div>
	)
}
