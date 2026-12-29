import type { Meta } from 'storybook-solidjs-vite'

import {
	AlertDialogBasic,
	AlertDialogConfirm,
	AlertDialogPending,
} from './alert-dialog-cases'
import { AlertDialogComposed } from './alert-dialog-composed'
import { reviewStory } from './review-stage'

// The UI SDK AlertDialog's documented states with Dialog's look
// (stories/fluid/alert-dialog-cases.tsx;
// docs/ui-sdk-migration/components/alert-dialog.md).
const meta = { title: 'Fluid/Alert dialog' } satisfies Meta

export default meta

/** A question and its answers; Cancel takes focus, an outside press is ignored. */
export const Basic = reviewStory(() => <AlertDialogBasic />, {
	case: 'alert-dialog-basic',
})
/** An answer's `action` returning a Promise keeps it open and pending. */
export const Pending = reviewStory(() => <AlertDialogPending />, {
	case: 'alert-dialog-pending',
})
/** `createConfirm()`: one alert dialog for every row, `await confirm(row)`. */
export const Confirm = reviewStory(() => <AlertDialogConfirm />, {
	case: 'alert-dialog-confirm',
})
/**
 * Composed from the layers: an alert dialog from `primitives/alert-dialog` and
 * `stylex/dialog` only, beside the pre-bound one.
 */
export const ComposedFromTheLayers = reviewStory(
	() => <AlertDialogComposed />,
	{ case: 'alert-dialog-composed', name: 'Composed from the layers' },
)
