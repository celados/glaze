import type { Meta } from 'storybook-solidjs-vite'

import { reviewStory } from './review-stage'
import {
	ToastActions,
	ToastCloseButton,
	ToastDefault,
	ToastExpanded,
	ToastPosition,
	ToastPromise,
	ToastTypes,
	type Align,
	type Side,
} from './toast-cases'
import { ToastComposed } from './toast-composed'

// The UI SDK Toast's documented states with Glaze's look
// (stories/fluid/toast-cases.tsx; docs/ui-sdk-migration/components/toast.md).
const meta = { title: 'Fluid/Toast' } satisfies Meta

export default meta

/** A toast with a description; several stack, the newest in front. */
export const Default = reviewStory(() => <ToastDefault />, {
	case: 'toast-default',
})
/** A status glyph per type, a spinner while loading. */
export const Types = reviewStory(() => <ToastTypes />, { case: 'toast-types' })
/** An action and a cancel button. */
export const Actions = reviewStory(() => <ToastActions />, {
	case: 'toast-actions',
})
/** `toast.promise`: loading, then the result in place. */
export const PromiseToast = reviewStory(() => <ToastPromise />, {
	case: 'toast-promise',
	name: 'Promise',
})
/** `side` and `align` on the region. */
export const Position = reviewStory<{ side: Side; align: Align }>(
	(args) => <ToastPosition side={args.side} align={args.align} />,
	{
		case: 'toast-position',
		args: { side: 'top', align: 'center' },
		argTypes: {
			side: { control: 'inline-radio', options: ['top', 'bottom'] },
			align: { control: 'inline-radio', options: ['start', 'center', 'end'] },
		},
	},
)
/** `closeLabel`: an × on every toast. */
export const CloseButton = reviewStory(() => <ToastCloseButton />, {
	case: 'toast-close-button',
})
/** `expanded`: the stack stays fanned out. */
export const Expanded = reviewStory(() => <ToastExpanded />, {
	case: 'toast-expanded',
})
/**
 * Composed from the layers: a stack from `primitives/toast` and `stylex/toast`
 * only, beside the pre-bound region.
 */
export const ComposedFromTheLayers = reviewStory(() => <ToastComposed />, {
	case: 'toast-composed',
	name: 'Composed from the layers',
})
