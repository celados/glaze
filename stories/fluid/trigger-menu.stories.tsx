import type { Meta } from 'storybook-solidjs-vite'

import { reviewStory } from './review-stage'
import {
	TriggerMenuCommands,
	TriggerMenuControllerCase,
	TriggerMenuControlled,
	TriggerMenuLoading,
	TriggerMenuLong,
	TriggerMenuMentions,
	TriggerMenuNativeProps,
	TriggerMenuRows,
	TriggerMenuRtl,
	TriggerMenuSingleLine,
	TriggerMenuTriggers,
} from './trigger-menu-cases'
import { TriggerMenuComposed } from './trigger-menu-composed'

// The UI SDK Trigger Menu's documented states with Glaze's look
// (stories/fluid/trigger-menu-cases.tsx;
// docs/ui-sdk-migration/components/trigger-menu.md).
const meta = { title: 'Fluid/Trigger Menu' } satisfies Meta

export default meta

/** `@` suggests people in a Glaze Field; the empty line when no one matches. */
export const Mentions = reviewStory(() => <TriggerMenuMentions />, {
	case: 'trigger-menu-mentions',
})
/** `@`, `/` at the start and `#` (loaded) in one field, as data. */
export const Triggers = reviewStory(() => <TriggerMenuTriggers />, {
	case: 'trigger-menu-triggers',
})
/** Commands with arguments: the ghost hint at the caret. */
export const Commands = reviewStory(() => <TriggerMenuCommands />, {
	case: 'trigger-menu-commands',
})
/** Composed rows: glyphs, descriptions, groups, a separator, a disabled row. */
export const Rows = reviewStory(() => <TriggerMenuRows />, {
	case: 'trigger-menu-rows',
})
/** A loader: loading, then not found. */
export const Loading = reviewStory(() => <TriggerMenuLoading />, {
	case: 'trigger-menu-loading',
})
/** A single-line `<input>` with `autoHighlight={false}`. */
export const SingleLine = reviewStory(() => <TriggerMenuSingleLine />, {
	case: 'trigger-menu-single-line',
})
/** A long list scrolls. */
export const Long = reviewStory(() => <TriggerMenuLong />, {
	case: 'trigger-menu-long',
})
/** `open` / `onOpenChange` from the page; `shortcut` reopens. */
export const Controlled = reviewStory(() => <TriggerMenuControlled />, {
	case: 'trigger-menu-controlled',
})
/** `createTriggerMenuController()`. */
export const Controller = reviewStory(() => <TriggerMenuControllerCase />, {
	case: 'trigger-menu-controller',
})
/** Native attributes, `class`, `style` and a handler on the popup. */
export const NativeProps = reviewStory(() => <TriggerMenuNativeProps />, {
	case: 'trigger-menu-native-props',
})
/** Right to left. */
export const Rtl = reviewStory(() => <TriggerMenuRtl />, {
	case: 'trigger-menu-rtl',
})
/**
 * Composed from the layers: a trigger menu from `primitives/trigger-menu`,
 * `primitives/scroll-area` and the style functions only, beside the pre-bound
 * one.
 */
export const ComposedFromTheLayers = reviewStory(
	() => <TriggerMenuComposed />,
	{ case: 'trigger-menu-composed', name: 'Composed from the layers' },
)
