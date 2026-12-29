import type { Meta } from 'storybook-solidjs-vite'

import { fluidStory } from './fluid-story'
import { reviewStory } from './review-stage'
import {
	SelectComposed,
	SelectControlled,
	SelectControllerCase,
	SelectForm,
	SelectInField,
	SelectInPopover,
	SelectMultiple,
	SelectNative,
	SelectObjectValues,
	SelectPlacement,
	SelectPresentation,
	SelectRtl,
	SelectSearchable,
	SelectSearchableMultiple,
	SelectSearchableRecent,
	SelectUnderline,
	type Align,
	type Presentation as PresentationMode,
	type Side,
} from './select-cases'
import { SelectComposedLayers } from './select-composed'
import {
	SelectDocsDisabled,
	SelectDocsError,
	SelectDocsExample,
	SelectDocsGroups,
	SelectDocsIconOnly,
	SelectDocsIcons,
	SelectDocsScrollable,
	SelectDocsVariants,
} from './select-docs'

// One story per section of FF's Select docs page (reference cases
// `docs-select[-<section>]`), in the page's order, then the `fluid-select`
// fixture states (stories/previews/fluid-fixture.tsx) and the UI SDK states
// (./select-cases.tsx).
const meta = { title: 'Fluid/Select' } satisfies Meta

export default meta

export const Basic = reviewStory(() => <SelectDocsExample />, {
	case: 'docs-select',
})
export const Variants = reviewStory(() => <SelectDocsVariants />, {
	case: 'docs-select-variants',
})
export const WithIcons = reviewStory(() => <SelectDocsIcons />, {
	case: 'docs-select-with-icons',
})
export const Groups = reviewStory(() => <SelectDocsGroups />, {
	case: 'docs-select-groups',
})
export const ScrollableList = reviewStory(() => <SelectDocsScrollable />, {
	case: 'docs-select-scrollable-list',
})
export const ErrorState = reviewStory(() => <SelectDocsError />, {
	case: 'docs-select-error-state',
})
export const Disabled = reviewStory(() => <SelectDocsDisabled />, {
	case: 'docs-select-disabled',
})
export const Fixture = fluidStory('fluid-select', 'default')
export const Empty = fluidStory('fluid-select', 'empty')
export const Borderless = fluidStory('fluid-select', 'borderless')
export const Error = fluidStory('fluid-select', 'error')

/** Glaze only: a square, icon-only trigger for narrow layouts. */
export const IconOnly = reviewStory(() => <SelectDocsIconOnly />, {
	case: 'docs-select-icon-only',
})

/** `multiple`: an array value; rows toggle and the list stays open. */
export const Multiple = reviewStory(() => <SelectMultiple />, {
	case: 'select-multiple',
})
/** `search`: a field at the top of the list filters the rows (open). */
export const Searchable = reviewStory(() => <SelectSearchable />, {
	case: 'select-searchable',
})
/** `search` with `multiple`. */
export const SearchableMultiple = reviewStory(
	() => <SelectSearchableMultiple />,
	{ case: 'select-searchable-multiple' },
)
/** `search` with `emptyItems`: recent choices until something is typed. */
export const SearchableRecent = reviewStory(() => <SelectSearchableRecent />, {
	case: 'select-searchable-recent',
})
/** `value` and `open`, each controlled and set from outside. */
export const Controlled = reviewStory(() => <SelectControlled />, {
	case: 'select-controlled',
})
/** `createSelectController()` driving the select from outside. */
export const Controller = reviewStory(() => <SelectControllerCase />, {
	case: 'select-controller',
})
/** `presentation`: `popover` (default), `sheet`, or `auto`. */
export const Presentation = reviewStory<{ presentation: PresentationMode }>(
	(args) => <SelectPresentation presentation={args.presentation} />,
	{
		case: 'select-presentation',
		args: { presentation: 'popover' },
		argTypes: {
			presentation: {
				control: 'inline-radio',
				options: ['popover', 'sheet', 'auto'],
			},
		},
	},
)
/** `side`, `align` and `alignItemWithTrigger` on the content. */
export const Placement = reviewStory<{
	side: Side
	align: Align
	alignItemWithTrigger: boolean
}>(
	(args) => (
		<SelectPlacement
			side={args.side}
			align={args.align}
			alignItemWithTrigger={args.alignItemWithTrigger}
		/>
	),
	{
		case: 'select-placement',
		args: { side: 'bottom', align: 'start', alignItemWithTrigger: false },
		argTypes: {
			side: { control: 'inline-radio', options: ['top', 'bottom'] },
			align: { control: 'inline-radio', options: ['start', 'center', 'end'] },
			alignItemWithTrigger: { control: 'boolean' },
		},
	},
)
/** Inside a Popover. */
export const InPopover = reviewStory(() => <SelectInPopover />, {
	case: 'select-in-popover',
})
/** Right to left. */
export const Rtl = reviewStory(() => <SelectRtl />, { case: 'select-rtl' })
/** Native forms: name, required, reset, disabled, read-only, fieldset, `form`. */
export const Form = reviewStory(() => <SelectForm />, { case: 'select-form' })
/** Inside a Glaze FieldRoot (Ark layer): label, helper text and state reach it. */
export const InField = reviewStory<{
	readOnly: boolean
	disabled: boolean
	invalid: boolean
}>(
	(args) => (
		<SelectInField
			readOnly={args.readOnly}
			disabled={args.disabled}
			invalid={args.invalid}
		/>
	),
	{
		case: 'select-in-field',
		args: { readOnly: false, disabled: false, invalid: false },
		argTypes: {
			readOnly: { control: 'boolean' },
			disabled: { control: 'boolean' },
			invalid: { control: 'boolean' },
		},
	},
)
/** `Select<Member>`: object values. */
export const ObjectValues = reviewStory(() => <SelectObjectValues />, {
	case: 'select-object-values',
})
/** Native attributes and handlers on the trigger and the list. */
export const Native = reviewStory(() => <SelectNative />, {
	case: 'select-native',
})
/**
 * Composed from the layers: a Select in a Field from `primitives/field`,
 * `primitives/select`, `primitives/control-frame` and the `stylex/*` looks
 * only, beside the pre-bound one.
 */
export const ComposedFromTheLayers = reviewStory(
	() => <SelectComposedLayers />,
	{ case: 'select-composed-layers', name: 'Composed from the layers' },
)
/** Editorial underline trigger (`variant="underline"`). */
export const Underline = reviewStory(() => <SelectUnderline />, {
	case: 'select-underline',
})
/** Composed rows with no `items`: the value key shows until the list mounts. */
export const Composed = reviewStory(() => <SelectComposed />, {
	case: 'select-composed',
})
