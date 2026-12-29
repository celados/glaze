import type { Meta } from 'storybook-solidjs-vite'

import {
	ComboboxBasic,
	ComboboxControlled,
	ComboboxControllerCase,
	ComboboxCreating,
	ComboboxEmpty,
	ComboboxError,
	ComboboxForm,
	ComboboxGroups,
	ComboboxHideSelected,
	ComboboxHideSelectedGuarded,
	ComboboxIcons,
	ComboboxInField,
	ComboboxLocked,
	ComboboxLong,
	ComboboxManyChips,
	ComboboxMultiple,
	ComboboxNative,
	ComboboxVariants,
} from './combobox-cases'
import { ComboboxComposedLayers } from './combobox-composed'
import { reviewStory } from './review-stage'

// Combobox on UI SDK: UI SDK's documented states with Glaze's look
// (stories/fluid/combobox-cases.tsx) and the inheritance scenarios that apply
// (docs/ui-sdk-migration/components/combobox.md).
const meta = { title: 'Fluid/Combobox' } satisfies Meta

export default meta

/** A single choice; nothing chosen yet. */
export const Basic = reviewStory(() => <ComboboxBasic />, {
	case: 'combobox-basic',
})
/** A default value: the input shows its label before the list opens. */
export const Single = reviewStory(() => <ComboboxBasic defaultValue="nuxt" />, {
	case: 'combobox-single',
})
/** A search glyph, a clear button and rows with icons. */
export const WithIcons = reviewStory(() => <ComboboxIcons />, {
	case: 'combobox-icons',
})
/** Groups named by their labels, and a separator. */
export const Groups = reviewStory(() => <ComboboxGroups />, {
	case: 'combobox-groups',
})
/** A long list scrolls inside the popup. */
export const LongList = reviewStory(() => <ComboboxLong />, {
	case: 'combobox-long',
})
/** `multiple`: chips in the box; Backspace removes the last. */
export const Multiple = reviewStory(() => <ComboboxMultiple />, {
	case: 'combobox-multiple',
})
/** `hideSelected`: picks leave the list; the chips bring them back. */
export const HideSelected = reviewStory(() => <ComboboxHideSelected />, {
	case: 'combobox-hide-selected',
})
/** `hideSelected` with every item picked: the list says so. */
export const AllSelected = reviewStory(
	() => (
		<ComboboxHideSelected
			defaultValue={[
				'next',
				'sveltekit',
				'nuxt',
				'remix',
				'astro',
				'solidstart',
			]}
		/>
	),
	{ case: 'combobox-all-selected' },
)
/** `hideSelected` uncontrolled: chosen values leave the recent suggestions; a canceled pick stays. */
export const HideSelectedGuarded = reviewStory(
	() => <ComboboxHideSelectedGuarded />,
	{ case: 'combobox-hide-selected-guarded' },
)
/** `variant`: bordered and borderless boxes. */
export const Variants = reviewStory(() => <ComboboxVariants />, {
	case: 'combobox-variants',
})
/** Five chips: they wrap under the clear button and the chevron. */
export const ManyChips = reviewStory(() => <ComboboxManyChips />, {
	case: 'combobox-many-chips',
})
/** `ComboboxCreate`: create a label from the query. */
export const CreateFromTheQuery = reviewStory(() => <ComboboxCreating />, {
	case: 'combobox-create',
})
/** Nothing matches: the empty line. */
export const Empty = reviewStory(() => <ComboboxEmpty />, {
	case: 'combobox-empty',
})
/** `error`: the danger ring and the message. */
export const Error = reviewStory(() => <ComboboxError />, {
	case: 'combobox-error',
})
/** `disabled` and `readOnly`, single and multiple. */
export const DisabledAndReadOnly = reviewStory(() => <ComboboxLocked />, {
	case: 'combobox-locked',
})
/** `value` and `open`, each controlled and set from outside. */
export const Controlled = reviewStory(() => <ComboboxControlled />, {
	case: 'combobox-controlled',
})
/** `createComboboxController()` driving it from outside. */
export const Controller = reviewStory(() => <ComboboxControllerCase />, {
	case: 'combobox-controller',
})
/** Inside a Glaze Field. */
export const InField = reviewStory<{ invalid: boolean; disabled: boolean }>(
	(args) => <ComboboxInField invalid={args.invalid} disabled={args.disabled} />,
	{
		case: 'combobox-in-field',
		args: { invalid: false, disabled: false },
		argTypes: {
			invalid: { control: 'boolean' },
			disabled: { control: 'boolean' },
		},
	},
)
/** Native forms: name, multiple, reset. */
export const Form = reviewStory(() => <ComboboxForm />, {
	case: 'combobox-form',
})
/** Native attributes and handlers on the input and the popup. */
export const Native = reviewStory(() => <ComboboxNative />, {
	case: 'combobox-native',
})
/** Composed from the layers, beside the pre-bound one. */
export const ComposedFromTheLayers = reviewStory(
	() => <ComboboxComposedLayers />,
	{ case: 'combobox-composed-layers', name: 'Composed from the layers' },
)
