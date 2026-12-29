import type { Meta } from 'storybook-solidjs-vite'

import type { FieldDocsArgs } from '../../verification/fluid/docs-data/field'

import {
	FieldActions,
	FieldControls,
	FieldDecorations,
	FieldInFieldset,
	FieldLabelAction,
	FieldMessages,
	FieldMultipleErrors,
	FieldNativeProps,
	FieldOrientation,
	FieldParts,
	FieldReserve,
	FieldRtl,
	FieldSelect,
	FieldServerError,
	FieldTextareaSuccess,
	FieldUnderline,
	FieldUnderlineForm,
	FieldValidation,
	FieldWithControls,
} from './field-cases'
import { FieldComposed } from './field-composed'
import {
	FieldDocsBasic,
	FieldDocsError,
	FieldDocsMultiple,
	FieldPlayground,
	fieldPlaygroundArgs,
	fieldPlaygroundArgTypes,
} from './field-docs'
import { reviewStory } from './review-stage'

// One story per section of FF's InputGroup docs page (reference cases
// `docs-input-group[-<section>]`), in the page's order, after a Playground whose
// configuration is the Controls panel. The rest are UI SDK's documented Field
// states with Glaze's look (stories/fluid/field-cases.tsx).
const meta = { title: 'Fluid/Field' } satisfies Meta

export default meta

export const Playground = reviewStory<FieldDocsArgs>(
	(args) => <FieldPlayground {...args} />,
	{
		case: 'docs-input-group-playground',
		args: fieldPlaygroundArgs,
		argTypes: fieldPlaygroundArgTypes,
	},
)
export const Basic = reviewStory(() => <FieldDocsBasic />, {
	case: 'docs-input-group',
})
export const MultipleFields = reviewStory(() => <FieldDocsMultiple />, {
	case: 'docs-input-group-multiple-fields',
})
export const ErrorState = reviewStory(() => <FieldDocsError />, {
	case: 'docs-input-group-error-state',
})
/** Label, control, description; a required mark; a disabled field. */
export const Parts = reviewStory(() => <FieldParts />, { case: 'field-parts' })
/** Native validation after a submit, per validity key, and Reset. */
export const Validation = reviewStory(() => <FieldValidation />, {
	case: 'field-validation',
})
/** `invalid` from the app (a server reply), cleared on the next edit. */
export const ServerError = reviewStory(() => <FieldServerError />, {
	case: 'field-server-error',
})
/** A textarea and a native select through `render`. */
export const Controls = reviewStory(() => <FieldControls />, {
	case: 'field-controls',
})
/** Glaze's Switch and Select in a field. */
export const WithControls = reviewStory<{
	disabled: boolean
	invalid: boolean
}>((args) => <FieldWithControls {...args} />, {
	case: 'field-with-controls',
	args: { disabled: false, invalid: false },
	argTypes: {
		disabled: { control: 'boolean' },
		invalid: { control: 'boolean' },
	},
})
/** A disabling `<fieldset>` around a field. */
export const InFieldset = reviewStory(() => <FieldInFieldset />, {
	case: 'field-in-fieldset',
})
/** Right to left. */
export const Rtl = reviewStory(() => <FieldRtl />, { case: 'field-rtl' })
/** Native attributes, handlers, `render` and a dynamic `styles` value. */
export const NativeProps = reviewStory(() => <FieldNativeProps />, {
	case: 'field-native-props',
})
/** Icons, the success tick, a reveal action, a trailing glyph, a suffix. */
export const Decorations = reviewStory(() => <FieldDecorations />, {
	case: 'field-decorations',
})
/** An action beside the label, also with a visually hidden label. */
export const LabelAction = reviewStory(() => <FieldLabelAction />, {
	case: 'field-label-action',
})
/** A description beside an error; a reserved message line. */
export const Messages = reviewStory(() => <FieldMessages />, {
	case: 'field-messages',
})
/** Several errors, deduplicated by the app. */
export const MultipleErrors = reviewStory(() => <FieldMultipleErrors />, {
	case: 'field-multiple-errors',
})
/** Horizontal and responsive fields. */
export const Orientation = reviewStory(() => <FieldOrientation />, {
	case: 'field-orientation',
})
/** Disabled actions: from the field, a read-only control, their own `disabled`. */
export const Actions = reviewStory(() => <FieldActions />, {
	case: 'field-actions',
})
/** A textarea in a decorated box (the field's `success`, an icon). */
export const TextareaSuccess = reviewStory(() => <FieldTextareaSuccess />, {
	case: 'field-textarea-success',
})
/**
 * Reserved message lines (`reserveMessage`, `reserveMessage={2}`) at both
 * sizes.
 */
export const Reserve = reviewStory(() => <FieldReserve />, {
	case: 'field-reserve',
})
/** Glaze's Select in a field: the control frame around its trigger. */
export const SelectInField = reviewStory(() => <FieldSelect />, {
	case: 'field-select',
})
/** Editorial underline variant across text, decorated, textarea and Select fields. */
export const Underline = reviewStory(() => <FieldUnderline />, {
	case: 'field-underline',
})
/** Editorial underline form mixing email, password, select and date picker. */
export const UnderlineForm = reviewStory(() => <FieldUnderlineForm />, {
	case: 'field-underline-form',
})
/**
 * Composed from the layers: an app's own `<input>` in the public
 * `ControlFrame`, with a `FrameAction` and the field's `FrameTick`, joining
 * Glaze's Field (label, description, error, success).
 */
export const ComposedFromTheLayers = reviewStory(() => <FieldComposed />, {
	case: 'field-composed',
	name: 'Composed from the layers',
})
