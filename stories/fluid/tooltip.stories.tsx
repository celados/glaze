import type { Meta } from 'storybook-solidjs-vite'

import { reviewStory } from './review-stage'
import {
	TooltipAnchor,
	TooltipBasic,
	TooltipController,
	TooltipDescription,
	TooltipDisabledButton,
	TooltipGroup,
	TooltipOnPopoverTrigger,
	TooltipShortcutCase,
	TooltipSides,
	type Side,
} from './tooltip-cases'
import { TooltipComposed } from './tooltip-composed'

// The UI SDK Tooltip's documented states with Glaze's look
// (stories/fluid/tooltip-cases.tsx; docs/ui-sdk-migration/components/tooltip.md).
const meta = { title: 'Fluid/Tooltip' } satisfies Meta

export default meta

/** An icon button the tooltip names. */
export const Basic = reviewStory(() => <TooltipBasic />, {
	case: 'tooltip-basic',
})
/** A named button the tooltip describes. */
export const Description = reviewStory(() => <TooltipDescription />, {
	case: 'tooltip-description',
})
/** The root's `shortcut` as a keycap. */
export const Shortcut = reviewStory(() => <TooltipShortcutCase />, {
	case: 'tooltip-shortcut',
})
/** `side` on the content, rendered open. */
export const Sides = reviewStory<{ side: Side }>(
	(args) => <TooltipSides side={args.side} />,
	{
		case: 'tooltip-sides',
		args: { side: 'top' },
		argTypes: {
			side: {
				control: 'inline-radio',
				options: ['top', 'right', 'bottom', 'left'],
			},
		},
	},
)
/** A toolbar: after the first, tooltips open at once, one at a time. */
export const Group = reviewStory(() => <TooltipGroup />, {
	case: 'tooltip-group',
})
/** An `aria-disabled` button whose tooltip says why. */
export const DisabledButton = reviewStory(() => <TooltipDisabledButton />, {
	case: 'tooltip-disabled-button',
})
/** `anchor`: placed against a field rather than its trigger. */
export const Anchor = reviewStory(() => <TooltipAnchor />, {
	case: 'tooltip-anchor',
})
/** On a popover's trigger: hover shows the tooltip, a press the popover. */
export const OnPopoverTrigger = reviewStory(() => <TooltipOnPopoverTrigger />, {
	case: 'tooltip-on-popover-trigger',
})
/** `createTooltipController()`: one tooltip for many triggers. */
export const Controller = reviewStory(() => <TooltipController />, {
	case: 'tooltip-controller',
})
/**
 * Composed from the layers: a tooltip from `primitives/tooltip` and
 * `stylex/tooltip` only, beside the pre-bound one.
 */
export const ComposedFromTheLayers = reviewStory(() => <TooltipComposed />, {
	case: 'tooltip-composed',
	name: 'Composed from the layers',
})
