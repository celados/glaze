import type { Meta } from 'storybook-solidjs-vite'

import {
	HoverCardController,
	HoverCardDefault,
	HoverCardOpen,
	HoverCardSides,
	type Side,
} from './hover-card-cases'
import { HoverCardComposed } from './hover-card-composed'
import { reviewStory } from './review-stage'

// The UI SDK HoverCard's documented states with Glaze's look
// (stories/fluid/hover-card-cases.tsx;
// docs/ui-sdk-migration/components/hover-card.md).
const meta = { title: 'Fluid/Hover card' } satisfies Meta

export default meta

/** A link's preview after a rest of the pointer or keyboard focus. */
export const Default = reviewStory(() => <HoverCardDefault />, {
	case: 'hover-card-default',
})
/** `defaultOpen`: rendered open. */
export const Open = reviewStory(() => <HoverCardOpen />, {
	case: 'hover-card-open',
})
/** `side` on the content. */
export const Sides = reviewStory<{ side: Side }>(
	(args) => <HoverCardSides side={args.side} />,
	{
		case: 'hover-card-sides',
		args: { side: 'top' },
		argTypes: {
			side: {
				control: 'inline-radio',
				options: ['top', 'right', 'bottom', 'left'],
			},
		},
	},
)
/** `createHoverCardController()`: one card for many links. */
export const Controller = reviewStory(() => <HoverCardController />, {
	case: 'hover-card-controller',
})
/**
 * Composed from the layers: a hover card from `primitives/hover-card` and
 * `stylex/hover-card` only, beside the pre-bound one.
 */
export const ComposedFromTheLayers = reviewStory(() => <HoverCardComposed />, {
	case: 'hover-card-composed',
	name: 'Composed from the layers',
})
