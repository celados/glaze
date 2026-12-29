import type { Meta } from 'storybook-solidjs-vite'

import { fluidStory } from './fluid-story'
import {
	PopoverController as ControllerCase,
	PopoverControlled,
	PopoverDynamicStyles,
	PopoverHover,
	PopoverInScroll,
	PopoverKeepMounted,
	PopoverModal,
	PopoverNative,
	PopoverNested,
	PopoverNoDismiss,
	PopoverPlacement,
	PopoverPresentation,
	PopoverRetunedMotion,
	PopoverSides,
	type Align,
	type ModalMode,
	type Presentation as PresentationMode,
	type Side,
} from './popover-cases'
import { PopoverComposed } from './popover-composed'
import { reviewStory } from './review-stage'

// Scenarios: the `fluid-popover` case (stories/previews/fluid-fixture-overlays.tsx)
// and the UI SDK states in ./popover-cases.tsx. FF has no general popover; its
// nearest part is the color picker's popup, compared on Fluid/Color picker
// (Popover).
const meta = { title: 'Fluid/Popover' } satisfies Meta

export default meta

export const Default = fluidStory('fluid-popover', 'default', {})
/** `defaultOpen`: rendered open, focus left where it is. */
export const Open = fluidStory('fluid-popover', 'open')
export const Top = fluidStory('fluid-popover', 'top')
/** Glaze-only: more content than fits; the body scrolls inside the panel. */
export const Tall = fluidStory('fluid-popover', 'tall')
/** `side` and `align` on the content; it flips and shifts to stay in view. */
export const Placement = reviewStory<{ side: Side; align: Align }>(
	(args) => <PopoverPlacement side={args.side} align={args.align} />,
	{
		case: 'popover-placement',
		args: { side: 'bottom', align: 'center' },
		argTypes: {
			side: {
				control: 'inline-radio',
				options: ['top', 'right', 'bottom', 'left'],
			},
			align: { control: 'inline-radio', options: ['start', 'center', 'end'] },
		},
	},
)
/** One popover per side, each unfolding away from its trigger. */
export const Sides = reviewStory(() => <PopoverSides />, {
	case: 'popover-sides',
})
/** `modal`: `false` (default), `'trap-focus'`, or `true` (page inert). */
export const Modal = reviewStory<{ modal: ModalMode }>(
	(args) => <PopoverModal modal={args.modal} />,
	{
		case: 'popover-modal',
		args: { modal: 'false' },
		argTypes: {
			modal: {
				control: 'inline-radio',
				options: ['false', 'trap-focus', 'true'],
			},
		},
	},
)
/** `open` / `onOpenChange(open, details)`, and `open` set from outside. */
export const Controlled = reviewStory(() => <PopoverControlled />, {
	case: 'popover-controlled',
})
/** `dismissible={false}`: only Done closes it; refused dismissals are reported. */
export const NoDismiss = reviewStory(() => <PopoverNoDismiss />, {
	case: 'popover-no-dismiss',
})
/** `createPopoverController()`: triggers outside the root, payloads, `open()`. */
export const Controller = reviewStory(() => <ControllerCase />, {
	case: 'popover-controller',
})
/** The trigger in a scrolling region; the panel stays attached. */
export const InScrollContainer = reviewStory(() => <PopoverInScroll />, {
	case: 'popover-in-scroll',
})
/** A popover opened from inside another. */
export const Nested = reviewStory(() => <PopoverNested />, {
	case: 'popover-nested',
})
/** Native attributes and handlers on the trigger and the panel. */
export const Native = reviewStory(() => <PopoverNative />, {
	case: 'popover-native',
})
/**
 * `presentation`: `popover` (default) floats beside the trigger; `sheet` comes
 * up from the bottom edge and can be swiped away; `auto` is a sheet on small
 * touch screens.
 */
export const Presentation = reviewStory<{ presentation: PresentationMode }>(
	(args) => <PopoverPresentation presentation={args.presentation} />,
	{
		case: 'popover-presentation',
		args: { presentation: 'sheet' },
		argTypes: {
			presentation: {
				control: 'inline-radio',
				options: ['popover', 'sheet', 'auto'],
			},
		},
	},
)
/** Dynamic StyleX recipes on `styles` and `contentStyles`, beside `style`. */
export const DynamicStyles = reviewStory<{ width: number; inset: number }>(
	(args) => <PopoverDynamicStyles width={args.width} inset={args.inset} />,
	{
		case: 'popover-dynamic-styles',
		args: { width: 420, inset: 20 },
		argTypes: {
			width: { control: { type: 'range', min: 160, max: 480 } },
			inset: { control: { type: 'range', min: 0, max: 32 } },
		},
	},
)
/** A region themed with `motionTheme()`: the `moderate` tier retuned. */
export const RetunedMotion = reviewStory(() => <PopoverRetunedMotion />, {
	case: 'popover-retuned-motion',
})
/** `openOnHover`: opens on a resting pointer, closes when it leaves. */
export const Hover = reviewStory(() => <PopoverHover />, {
	case: 'popover-hover',
})
/** `keepMounted`: the closed panel stays in the page, hidden. */
export const KeepMounted = reviewStory(() => <PopoverKeepMounted />, {
	case: 'popover-keep-mounted',
})
/**
 * Composed from the layers: a popover from `primitives/popover`,
 * `primitives/scroll-area` and `stylex/popover` only, beside the pre-bound
 * one.
 */
export const ComposedFromTheLayers = reviewStory(() => <PopoverComposed />, {
	case: 'popover-composed',
	name: 'Composed from the layers',
})
