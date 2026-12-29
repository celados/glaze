import type { Meta } from 'storybook-solidjs-vite'

import { reviewStory } from './review-stage'
import {
	TreeCheckable,
	TreeControllerCase,
	TreeDefault,
	TreeDisabled,
	TreeIcons,
	TreeItemStateChildren,
	TreeLinks,
	TreeMultiple,
	TreeNative,
} from './tree-cases'
import { TreeComposedLayers } from './tree-composed'

// Tree on UI SDK (docs/ui-sdk-migration/components/tree.md).
const meta = { title: 'Fluid/Tree' } satisfies Meta

export default meta

/** Data items, a branch expanded and a file chosen. */
export const Default = reviewStory(() => <TreeDefault />, {
	case: 'tree-default',
})
/** Every branch collapsed. */
export const Collapsed = reviewStory(() => <TreeDefault collapsed />, {
	case: 'tree-collapsed',
})
/** Composed items with glyphs. */
export const Icons = reviewStory(() => <TreeIcons />, { case: 'tree-icons' })
/** `mode="multiple"`. */
export const Multiple = reviewStory(() => <TreeMultiple />, {
	case: 'tree-multiple',
})
/** `disabled`. */
export const Disabled = reviewStory(() => <TreeDisabled />, {
	case: 'tree-disabled',
})
/** `paths` and the controller. */
export const Controller = reviewStory(() => <TreeControllerCase />, {
	case: 'tree-controller',
})
/** `checkable`: checked, unchecked and mixed boxes. */
export const Checkable = reviewStory(() => <TreeCheckable />, {
	case: 'tree-checkable',
})
/** Data items with `href`: link rows and the current page. */
export const Links = reviewStory(() => <TreeLinks />, { case: 'tree-links' })
/** Children as a function of the item's state. */
export const ItemState = reviewStory(() => <TreeItemStateChildren />, {
	case: 'tree-item-state',
})
/** Native attributes and handlers on an item. */
export const Native = reviewStory(() => <TreeNative />, {
	case: 'tree-native',
})
/** Composed from the layers, beside the pre-bound one. */
export const ComposedFromTheLayers = reviewStory(() => <TreeComposedLayers />, {
	case: 'tree-composed-layers',
	name: 'Composed from the layers',
})
