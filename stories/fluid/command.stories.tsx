import type { Meta } from 'storybook-solidjs-vite'

import {
	CommandBasic,
	CommandComposed,
	CommandControlled,
	CommandDestructive,
	CommandFilterBar,
	CommandInDialog,
	CommandLong,
	CommandLongGroups,
	CommandTabsAndFooter,
} from './command-cases'
import { CommandComposedLayers } from './command-composed'
import { reviewStory } from './review-stage'

// Command on UI SDK (docs/ui-sdk-migration/components/command.md).
const meta = { title: 'Fluid/Command' } satisfies Meta

export default meta

/** Data commands: groups, a disabled row, shortcuts, a page. */
export const Basic = reviewStory(() => <CommandBasic />, {
	case: 'command-basic',
})
/** Composed rows with icons; a pending action. */
export const CustomRows = reviewStory(() => <CommandComposed />, {
	case: 'command-custom-rows',
})
/** A destructive command in the danger colour. */
export const Destructive = reviewStory(() => <CommandDestructive />, {
	case: 'command-destructive',
})
/** Rows with descriptions; tabs under the field; the hint footer. */
export const TabsAndFooter = reviewStory(() => <CommandTabsAndFooter />, {
	case: 'command-tabs-footer',
})
/** A bar of compact filter controls under the field. */
export const Filters = reviewStory(() => <CommandFilterBar />, {
	case: 'command-filters',
})
/** A long list that scrolls. */
export const LongList = reviewStory(() => <CommandLong />, {
	case: 'command-long',
})
/** A long list in groups; a new query starts its results at the top. */
export const LongGroupedList = reviewStory(() => <CommandLongGroups />, {
	case: 'command-long-groups',
})
/** A palette in a dialog: the footer adds Close Esc; its hairline marks more rows below. */
export const InDialog = reviewStory(() => <CommandInDialog />, {
	case: 'command-in-dialog',
})
/** `query` and `value` controlled, and the controller. */
export const Controlled = reviewStory(() => <CommandControlled />, {
	case: 'command-controlled',
})
/** Composed from the layers, beside the pre-bound one. */
export const ComposedFromTheLayers = reviewStory(
	() => <CommandComposedLayers />,
	{
		case: 'command-composed-layers',
		name: 'Composed from the layers',
	},
)
