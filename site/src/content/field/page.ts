import type { DocPageData } from '../types'

import AppErrors from './examples/app-errors'
import appErrors from './examples/app-errors.tsx?code'
import Checkbox from './examples/checkbox'
import checkbox from './examples/checkbox.tsx?code'
import ChoiceCard from './examples/choice-card'
import choiceCard from './examples/choice-card.tsx?code'
import Decorations from './examples/decorations'
import decorations from './examples/decorations.tsx?code'
import Fieldset from './examples/fieldset'
import fieldset from './examples/fieldset.tsx?code'
import Form from './examples/form'
import form from './examples/form.tsx?code'
import Horizontal from './examples/horizontal'
import horizontal from './examples/horizontal.tsx?code'
import Icons from './examples/icons'
import icons from './examples/icons.tsx?code'
import Input from './examples/input'
import input from './examples/input.tsx?code'
import Select from './examples/select'
import select from './examples/select.tsx?code'
import Separator from './examples/separator'
import separator from './examples/separator.tsx?code'
import Success from './examples/success'
import success from './examples/success.tsx?code'
import Textarea from './examples/textarea'
import textarea from './examples/textarea.tsx?code'
import Validation from './examples/validation'
import validation from './examples/validation.tsx?code'

const page: DocPageData = {
	intro: `A control with its label, description and errors. \`Field\` ties them together
(\`for\`, \`aria-labelledby\`, \`aria-describedby\`, \`aria-invalid\`) around
whatever control is inside: \`FieldControl\` (a native input, or a textarea or
select through \`render\`), Glaze's [Checkbox](/docs/checkbox), Switch, Select,
or any control in the public \`ControlFrame\`. Validation is the browser's:
errors stay hidden until a submit finds the control invalid, or while
\`invalid\` is set. Group fields under a name with [Fieldset](/docs/fieldset).`,
	sections: [
		{
			title: 'Form',
			text: 'A whole form: a `FieldSet` with its legend and description, text fields with native validation, a Select, a required checkbox and a textarea. Submit it empty: the first invalid control takes focus and each field shows its message.',
			example: { Component: Form, code: form },
		},
		{
			title: 'Input',
			example: { Component: Input, code: input },
		},
		{
			title: 'Textarea',
			text: "`FieldControl`'s `render` swaps the `<input>` for a `<textarea>`. It grows with its text from three lines to ten, then scrolls.",
			example: { Component: Textarea, code: textarea },
		},
		{
			title: 'Select',
			text: "Glaze's Select takes its box from the field: the field's label names it, and its `disabled` and `invalid` reach it.",
			example: { Component: Select, code: select },
		},
		{
			title: 'Checkbox',
			text: 'A horizontal field puts the control beside its text. A `FieldLegend` with `variant="label"` names the set in a label\'s look.',
			example: { Component: Checkbox, code: checkbox },
		},
		{
			title: 'Choice card',
			text: 'A `FieldLabel` around a whole horizontal `Field` is one bordered, hoverable target. It must be the only `<label>`, so the parts inside render as `<span>`s through `render`; the inner `FieldLabel` is the title and still names the checkbox.',
			example: { Component: ChoiceCard, code: choiceCard },
		},
		{
			title: 'Fieldset',
			text: 'A [Fieldset](/docs/fieldset) names a group of fields with a legend and a description of its own.',
			example: { Component: Fieldset, code: fieldset },
		},
		{
			title: 'Validation and errors',
			text: "A `FieldError` per problem: `match` takes a validity key (`valueMissing`, `typeMismatch`, …); with no children it shows the browser's own message. Messages update as the value changes, and a reset hides them again. Submit to see them.",
			example: { Component: Validation, code: validation },
		},
		{
			title: 'Horizontal',
			text: '`orientation="horizontal"` puts the control beside a text column: at the start when it comes before the label, at the end when it comes after. `responsive` stays a column until the surrounding `FieldGroup` is 28rem wide.',
			example: { Component: Horizontal, code: horizontal },
		},
		{
			title: 'Separator',
			text: 'A hairline between two ways to fill the same form. A [Separator](/docs/separator) has no content, so the words sit between two of them.',
			example: { Component: Separator, code: separator },
		},
		{
			title: 'Errors from the app',
			text: "A server reply or a schema: set `invalid` and render `FieldError match` per message, duplicates collapsed. Clearing `invalid` on the next edit returns the field to the browser's validation.",
			example: { Component: AppErrors, code: appErrors },
		},
		{
			title: 'Icons',
			text: 'A leading `icon` inside the box wakes with the control: muted at rest, the text color and a heavier stroke on hover and focus.',
			example: { Component: Icons, code: icons },
		},
		{
			title: 'Suffix and actions',
			text: "`action` puts a quiet glyph button inside the box (a reveal toggle); `FieldLabel`'s `action` puts one on the label's row, outside the `<label>`. `suffix` is muted text after the value. `visuallyHidden` keeps a label for assistive technology only.",
			example: { Component: Decorations, code: decorations },
		},
		{
			title: 'Success and reserved lines',
			text: "`success` draws a tick in the box while the field is not invalid. `reserveMessage` keeps an error's room under the field, so an error appearing moves nothing below. Type fewer than seven characters, then seven.",
			example: { Component: Success, code: success },
		},
	],
	design: `- Labels are body text in the muted color above a control and full foreground beside one (horizontal), where they read as the control's own text. Invalid turns the label red; a required control adds an asterisk that is not part of its name.
- Labels, descriptions and errors sit flush with the control's left edge. The error leads with the circle-alert glyph.
- Stacked, label, control, description and error sit 4px apart; fields in a \`FieldGroup\` sit 12px apart. Side by side, the control and its text column take the size step's gap (8px, 4px compact).
- The box copies the Select trigger: a hairline ring that never moves at rest, the hover fill, a neutral foreground/40 ring on focus instead of an accent. Focus wins over the invalid red while the value is being fixed; disabled dims to 50%.
- A shown error opens from no height and fades in on the \`moderate\` spring; in a reserved room, and under reduced motion, it only fades.
- \`FieldGroup\` is a container, so \`orientation="responsive"\` switches to a row on the group's width, not the viewport's.
- Choice card: a \`FieldLabel\` around a whole horizontal \`Field\` becomes one bordered, hoverable card with the shape's container corner; keyboard focus rings the card instead of the checkbox, so the focus mark matches the target.`,
	api: [
		{
			name: 'Field',
			sdk: 'field',
			props: [
				{
					name: 'orientation',
					type: "'vertical' | 'horizontal' | 'responsive'",
					default: "'vertical'",
					description:
						'Stacked, the control beside its text column, or beside it once the surrounding `FieldGroup` is 28rem wide.',
				},
				{
					name: 'reserveMessage',
					type: 'boolean | number',
					description:
						'Keeps room for an error while none shows: `true` one caption line, a number that many lines.',
				},
				{
					name: 'success',
					type: 'boolean',
					description:
						"Draws a tick in the control's box while the field is not invalid. Decoration only.",
				},
				{
					name: 'size',
					type: "'default' | 'compact'",
					description: 'Pins the field to one size step.',
				},
				{
					name: 'styles',
					type: 'StyleArg',
					description: "StyleX overrides, composed after Glaze's.",
				},
			],
		},
		{
			name: 'FieldLabel',
			sdk: 'field',
			props: [
				{
					name: 'action',
					type: 'FieldAction',
					description:
						'An action on the label\'s row (a "Forgot password?" link), outside the `<label>`: `{ label, icon?, onClick?, pressed?, disabled?, render? }`.',
				},
				{
					name: 'visuallyHidden',
					type: 'boolean',
					default: 'false',
					description:
						'Keeps the label for assistive technology without drawing it.',
				},
			],
		},
		{
			name: 'FieldControl',
			sdk: 'field',
			description:
				'An `<input>` with every input attribute, or another native control through `render`.',
			props: [
				{
					name: 'icon',
					type: 'IconComponent',
					description: 'A leading glyph inside the box.',
				},
				{
					name: 'trailingIcon',
					type: 'IconComponent',
					description: 'A trailing glyph; the success tick replaces it.',
				},
				{
					name: 'suffix',
					type: 'string',
					description: 'Muted text after the value inside the box.',
				},
				{
					name: 'action',
					type: 'FieldAction',
					description:
						"A quiet button at the box's trailing edge, named by its `label`. Disabled while the control is disabled or read-only.",
				},
			],
		},
		{
			name: 'FieldError',
			sdk: 'field',
			props: [
				{
					name: 'match',
					type: 'boolean | ValidityKey',
					description:
						"UI SDK's: `true` always, a validity key for that problem, omitted any problem. Children omitted, the browser's message shows.",
				},
			],
		},
		{
			name: 'FieldGroup',
			sdk: 'field',
			props: [
				{
					name: 'size',
					type: "'default' | 'compact'",
					description: 'Pins the fields to one size step.',
				},
			],
		},
	],
}

export default page
