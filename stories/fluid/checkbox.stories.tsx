import type { Meta } from 'storybook-solidjs-vite'

import {
	CheckboxChoiceCards,
	CheckboxChoiceCardStates,
	CheckboxController,
	CheckboxForm,
	CheckboxGroupForm,
	CheckboxGroupParent,
	CheckboxGroupValue,
	CheckboxInField,
	CheckboxIndeterminate,
	CheckboxNativeProps,
	CheckboxOutsideLabels,
	CheckboxRtl,
	CheckboxStates,
} from './checkbox-cases'
import { CheckboxComposed } from './checkbox-composed'
import { CheckboxGroupDocsExample } from './checkbox-docs'
import { fluidStory } from './fluid-story'
import { reviewStory } from './review-stage'

// `Basic` is the only example section of FF's CheckboxGroup docs page (reference
// case `docs-checkbox-group`). `Fixture` is the `fluid-checkbox-group` scenario
// (FF CheckboxGroup); `Standalone` and `Bare` the Glaze-only standalone
// `fluid-checkbox` (stories/previews/fluid-fixture-forms.tsx). The rest are UI
// SDK's documented Checkbox states with Glaze's look
// (stories/fluid/checkbox-cases.tsx).
const meta = { title: 'Fluid/Checkbox' } satisfies Meta

export default meta

export const Basic = reviewStory(() => <CheckboxGroupDocsExample />, {
	case: 'docs-checkbox-group',
})
export const Fixture = fluidStory('fluid-checkbox-group', 'default')
export const Standalone = fluidStory('fluid-checkbox', 'default', {})
export const Bare = fluidStory('fluid-checkbox', 'bare')
/** `defaultChecked="indeterminate"`, `required` and the change details. */
export const Indeterminate = reviewStory(() => <CheckboxIndeterminate />, {
	case: 'checkbox-indeterminate',
})
/** Every state at rest, labeled and bare. */
export const States = reviewStory(() => <CheckboxStates />, {
	case: 'checkbox-states',
})
/** In a `Field`: named, described, invalid, disabled, required. */
export const InField = reviewStory(() => <CheckboxInField />, {
	case: 'checkbox-in-field',
})
/** Choice cards: a `FieldLabel` around a whole `Field`. */
export const ChoiceCards = reviewStory(() => <CheckboxChoiceCards />, {
	case: 'checkbox-choice-cards',
})
/** A choice card per state: unchecked, mixed, invalid, disabled, read-only. */
export const ChoiceCardStates = reviewStory(
	() => <CheckboxChoiceCardStates />,
	{
		case: 'checkbox-choice-card-states',
	},
)
/**
 * The group acceptance matrix: required, disabled, read-only, invalid,
 * fieldset, reset.
 */
export const GroupForm = reviewStory(() => <CheckboxGroupForm />, {
	case: 'checkbox-group-form',
})
/** `name`, `value`, `required`, `form` and Reset in a native form. */
export const Form = reviewStory(() => <CheckboxForm />, {
	case: 'checkbox-form',
})
/** A `<label for>` outside the checkbox, and a disabling `<fieldset>`. */
export const OutsideLabels = reviewStory(() => <CheckboxOutsideLabels />, {
	case: 'checkbox-outside-labels',
})
/** `controller` from `createCheckboxController()`, outside the checkbox. */
export const Controller = reviewStory(() => <CheckboxController />, {
	case: 'checkbox-controller',
})
/** `CheckboxGroup` with a controlled `value` and a group controller. */
export const GroupValue = reviewStory(() => <CheckboxGroupValue />, {
	case: 'checkbox-group-value',
})
/** A `parent` row checks the group and is mixed in between. */
export const GroupParent = reviewStory(() => <CheckboxGroupParent />, {
	case: 'checkbox-group-parent',
})
/** Right to left. */
export const Rtl = reviewStory(() => <CheckboxRtl />, { case: 'checkbox-rtl' })
/** Native attributes, handlers and `render` on the checkbox. */
export const NativeProps = reviewStory(() => <CheckboxNativeProps />, {
	case: 'checkbox-native-props',
})
/**
 * Composed from the layers: a checkbox and a group from `primitives/checkbox`,
 * `stylex/checkbox` and `motion/group` only, beside the pre-bound ones.
 */
export const ComposedFromTheLayers = reviewStory(() => <CheckboxComposed />, {
	case: 'checkbox-composed',
	name: 'Composed from the layers',
})
