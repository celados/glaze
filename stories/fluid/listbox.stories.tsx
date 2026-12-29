import type { Meta } from 'storybook-solidjs-vite'

import {
	ListboxControllerCase,
	ListboxGroups,
	ListboxHorizontal,
	ListboxIcons,
	ListboxInField,
	ListboxLocked,
	ListboxMultiple,
	ListboxNative,
	ListboxScrollable,
	ListboxSingle,
} from './listbox-cases'
import { ListboxComposedLayers } from './listbox-composed'
import { reviewStory } from './review-stage'

// Listbox on UI SDK (docs/ui-sdk-migration/components/listbox.md).
const meta = { title: 'Fluid/Listbox' } satisfies Meta

export default meta

/** One choice, chosen by a press, Space or Enter. */
export const Default = reviewStory(() => <ListboxSingle />, {
	case: 'listbox-default',
})
/** `activation="automatic"`: the selection follows focus. */
export const SelectionFollowsFocus = reviewStory(
	() => <ListboxSingle activation="automatic" />,
	{ case: 'listbox-automatic' },
)
/** `multiple`, with merged neighbouring rows. */
export const Multiple = reviewStory(() => <ListboxMultiple />, {
	case: 'listbox-multiple',
})
/** Groups and a separator. */
export const Groups = reviewStory(() => <ListboxGroups />, {
	case: 'listbox-groups',
})
/** Rows with icons. */
export const Icons = reviewStory(() => <ListboxIcons />, {
	case: 'listbox-icons',
})
/** `disabled` and `readOnly`. */
export const DisabledAndReadOnly = reviewStory(() => <ListboxLocked />, {
	case: 'listbox-locked',
})
/** A long list that scrolls. */
export const Scrollable = reviewStory(() => <ListboxScrollable />, {
	case: 'listbox-scrollable',
})
/** A long list with `virtualFocus`: the list keeps focus, one tab stop. */
export const ScrollableVirtualFocus = reviewStory(
	() => <ListboxScrollable virtualFocus />,
	{ case: 'listbox-scrollable-virtual-focus' },
)
/** `orientation="horizontal"`. */
export const Horizontal = reviewStory(() => <ListboxHorizontal />, {
	case: 'listbox-horizontal',
})
/** Inside a Field, named by its label. */
export const Labelled = reviewStory(() => <ListboxInField />, {
	case: 'listbox-labelled',
})
/** `createListboxController()`. */
export const Controller = reviewStory(() => <ListboxControllerCase />, {
	case: 'listbox-controller',
})
/** Native attributes and handlers. */
export const Native = reviewStory(() => <ListboxNative />, {
	case: 'listbox-native',
})
/** Composed from the layers, beside the pre-bound one. */
export const ComposedFromTheLayers = reviewStory(
	() => <ListboxComposedLayers />,
	{
		case: 'listbox-composed-layers',
		name: 'Composed from the layers',
	},
)
