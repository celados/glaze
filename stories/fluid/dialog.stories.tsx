import type { Meta } from 'storybook-solidjs-vite'

import {
	DialogBasic,
	DialogNoCloseButton,
	DialogControlled,
	DialogController,
	DialogNative,
	DialogNested,
	DialogNestedOverlays,
	DialogNoDismiss,
	DialogNonModal,
	DialogPresentation,
	DialogScrollable,
	DialogWidths,
	type Presentation as PresentationMode,
	type Width,
} from './dialog-cases'
import { DialogComposed } from './dialog-composed'
import { reviewStory } from './review-stage'

// The UI SDK Dialog's documented states with Glaze's look
// (stories/fluid/dialog-cases.tsx; docs/ui-sdk-migration/components/dialog.md).
const meta = { title: 'Fluid/Dialog' } satisfies Meta

export default meta

/** A modal panel over a scrim: title, description, a field, two answers. */
export const Basic = reviewStory(() => <DialogBasic />, {
	case: 'dialog-basic',
})
/** `closeButton={false}`: no ✕, for content with its own way out. */
export const NoCloseButton = reviewStory(() => <DialogNoCloseButton />, {
	case: 'dialog-no-close-button',
})
/** `width`: `sm` (400px), `lg` (540px), `xl` (880px). */
export const Widths = reviewStory<{ width: Width }>(
	(args) => <DialogWidths width={args.width} />,
	{
		case: 'dialog-widths',
		args: { width: 'lg' },
		argTypes: {
			width: { control: 'inline-radio', options: ['sm', 'lg', 'xl'] },
		},
	},
)
/** `modal={false}`: no scrim; the page stays usable and Tab can leave. */
export const NonModal = reviewStory(() => <DialogNonModal />, {
	case: 'dialog-non-modal',
})
/** `dismissible={false}`: only the answers close it; refusals are reported. */
export const NoDismiss = reviewStory(() => <DialogNoDismiss />, {
	case: 'dialog-no-dismiss',
})
/** `open` / `onOpenChange(open, details)`, and `open` set from outside. */
export const Controlled = reviewStory(() => <DialogControlled />, {
	case: 'dialog-controlled',
})
/** `createDialogController()`: one dialog for many rows, `open()` resolving. */
export const Controller = reviewStory(() => <DialogController />, {
	case: 'dialog-controller',
})
/** A dialog opened from inside another. */
export const Nested = reviewStory(() => <DialogNested />, {
	case: 'dialog-nested',
})
/** A Menu, a Popover and a Select inside a modal dialog. */
export const NestedOverlays = reviewStory(() => <DialogNestedOverlays />, {
	case: 'dialog-nested-overlays',
})
/** More content than fits: the body scrolls inside the panel. */
export const Scrollable = reviewStory(() => <DialogScrollable />, {
	case: 'dialog-scrollable',
})
/** `presentation`: `dialog`, `sheet` (from the bottom edge), or `auto`. */
export const Presentation = reviewStory<{ presentation: PresentationMode }>(
	(args) => <DialogPresentation presentation={args.presentation} />,
	{
		case: 'dialog-presentation',
		args: { presentation: 'sheet' },
		argTypes: {
			presentation: {
				control: 'inline-radio',
				options: ['dialog', 'sheet', 'auto'],
			},
		},
	},
)
/** Native attributes and handlers on the trigger, the scrim and the panel. */
export const Native = reviewStory(() => <DialogNative />, {
	case: 'dialog-native',
})
/**
 * Composed from the layers: a dialog from `primitives/dialog`,
 * `primitives/scroll-area` and `stylex/dialog` only, beside the pre-bound one.
 */
export const ComposedFromTheLayers = reviewStory(() => <DialogComposed />, {
	case: 'dialog-composed',
	name: 'Composed from the layers',
})
