import type { Meta } from 'storybook-solidjs-vite'

import {
	CollapsibleBasic,
	CollapsibleCanceled,
	CollapsibleController,
	CollapsibleDisabled,
	CollapsibleFlush,
	CollapsibleHiddenUntilFound,
	CollapsibleKeepMounted,
	CollapsibleNativeProps,
	CollapsibleRtl,
} from './collapsible-cases'
import { CollapsibleComposed } from './collapsible-composed'
import { reviewStory } from './review-stage'

// Collapsible on UI SDK: FF's disclosure (ThinkingSteps' trigger row and
// panel, FF's own disclosure on Radix Collapsible) in each `highlight`, and
// UI SDK's documented Collapsible states with Glaze's look
// (stories/fluid/collapsible-cases.tsx).
const meta = { title: 'Fluid/Collapsible' } satisfies Meta

export default meta

export const Closed = reviewStory(() => <CollapsibleBasic />, {
	case: 'collapsible-closed',
})
export const Open = reviewStory(() => <CollapsibleBasic defaultOpen />, {
	case: 'collapsible-open',
})
/** `highlight="item"`: the row and its panel tinted as one block while open. */
export const ItemHighlight = reviewStory(
	() => <CollapsibleBasic defaultOpen highlight="item" />,
	{
		case: 'collapsible-item',
	},
)
/** `highlight="none"`: only the hover fill. */
export const NoHighlight = reviewStory(
	() => <CollapsibleBasic defaultOpen highlight="none" />,
	{
		case: 'collapsible-none',
	},
)
/** `flush`: removes horizontal padding from the trigger and panel body. */
export const Flush = reviewStory(() => <CollapsibleFlush />, {
	case: 'collapsible-flush',
})
/** `disabled`: focusable, `aria-disabled`, never opens. */
export const Disabled = reviewStory(() => <CollapsibleDisabled />, {
	case: 'collapsible-disabled',
})
/**
 * `open` / `onOpenChange` with a `controller` from
 * `createCollapsibleController()`.
 */
export const Controller = reviewStory(() => <CollapsibleController />, {
	case: 'collapsible-controller',
})
/** `details.cancel()` refuses the change. */
export const Canceled = reviewStory(() => <CollapsibleCanceled />, {
	case: 'collapsible-canceled',
})
/** `keepMounted` on the panel. */
export const KeepMounted = reviewStory(() => <CollapsibleKeepMounted />, {
	case: 'collapsible-keep-mounted',
})
/** `hiddenUntilFound` on the panel. */
export const HiddenUntilFound = reviewStory(
	() => <CollapsibleHiddenUntilFound />,
	{
		case: 'collapsible-hidden-until-found',
	},
)
/** Right to left. */
export const Rtl = reviewStory(() => <CollapsibleRtl />, {
	case: 'collapsible-rtl',
})
/** Native attributes, handlers and `render` on UI SDK's parts. */
export const NativeProps = reviewStory(() => <CollapsibleNativeProps />, {
	case: 'collapsible-native-props',
})
/**
 * Composed from the layers: a disclosure from `primitives/collapsible` and
 * `stylex/collapsible` only, beside the pre-bound one.
 */
export const ComposedFromTheLayers = reviewStory(
	() => <CollapsibleComposed />,
	{
		case: 'collapsible-composed',
		name: 'Composed from the layers',
	},
)
