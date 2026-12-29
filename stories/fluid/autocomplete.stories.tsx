import type { Meta } from 'storybook-solidjs-vite'

import {
	AutocompleteBasic,
	AutocompleteControlled,
	AutocompleteDisabled,
	AutocompleteLoading,
	AutocompleteSearch,
} from './autocomplete-cases'
import { AutocompleteComposedLayers } from './autocomplete-composed'
import { reviewStory } from './review-stage'

// Autocomplete on UI SDK (docs/ui-sdk-migration/components/autocomplete.md):
// a text field with suggestions, in the combobox's look.
const meta = { title: 'Fluid/Autocomplete' } satisfies Meta

export default meta

/** Suggestions fill in the text; any text is valid. */
export const Basic = reviewStory(() => <AutocompleteBasic />, {
	case: 'autocomplete-basic',
})
/** `inlineComplete`: the first match completes the text after the caret. */
export const InlineCompletion = reviewStory(
	() => <AutocompleteBasic inlineComplete />,
	{ case: 'autocomplete-inline' },
)
/** A search box: glass, clear, groups, `submitOnSelect`. */
export const Search = reviewStory(() => <AutocompleteSearch />, {
	case: 'autocomplete-search',
})
/** `value` controlled, a trigger, and an error while empty. */
/** Loading in the field, after a beat. */
export const Loading = reviewStory(() => <AutocompleteLoading />, {
	case: 'autocomplete-loading',
})

export const Controlled = reviewStory(() => <AutocompleteControlled />, {
	case: 'autocomplete-controlled',
})
/** `disabled`. */
export const Disabled = reviewStory(() => <AutocompleteDisabled />, {
	case: 'autocomplete-disabled',
})
/** Composed from the layers, beside the pre-bound one. */
export const ComposedFromTheLayers = reviewStory(
	() => <AutocompleteComposedLayers />,
	{ case: 'autocomplete-composed-layers', name: 'Composed from the layers' },
)
