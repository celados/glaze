import source0 from '~/patterns/blocks/editable?pattern'

import type { DocPageData } from '../../types'

import Basic from './examples/basic'
import basic from './examples/basic.tsx?code'
import Controlled from './examples/controlled'
import controlled from './examples/controlled.tsx?code'
import DoubleClick from './examples/double-click'
import doubleClick from './examples/double-click.tsx?code'
import Placeholder from './examples/placeholder'
import placeholder from './examples/placeholder.tsx?code'
import States from './examples/states'
import states from './examples/states.tsx?code'

const page: DocPageData = {
	intro: `A pattern, not a library component: an in-place editor is an Input with the app's own preview and edit state, and each app wants its own activation, save rule and wording, so you copy it and change it. It is Glaze's Field and control frame around UI SDK's Input, with UI SDK's Button for the pencil, the check and the ×. At rest the value reads as text in the field's box; editing swaps in the input, in the same box.`,
	sections: [
		{
			title: 'Basic',
			text: 'Tab to the value, or press it, and the input takes its place with the text selected. Enter or the check saves, Escape or the × puts the saved value back, and leaving the field saves. Focus then returns to the pencil, so the next Tab moves on. `value` and `onValueChange` hold the saved value; the callback runs only when a save changes it.',
			example: { Component: Basic, code: basic },
		},
		{
			title: 'Placeholder',
			text: "`placeholder` shows while there is no value, muted. `{ edit, preview }` gives the preview and the input their own text. A leading `icon` wakes with the box like a Field control's.",
			example: { Component: Placeholder, code: placeholder },
		},
		{
			title: 'Double Click',
			text: '`activationMode="dblclick"` ignores a single press and takes the preview out of the tab order (the pencil stays). `submitMode="enter"` saves on Enter and the check only: leaving the field puts the value back.',
			example: { Component: DoubleClick, code: doubleClick },
		},
		{
			title: 'States',
			text: '`error` shows the message under the field and turns the box and the label danger; `success` draws the tick after the buttons. `readOnly` never edits and dims the pencil; `disabled` dims the whole field and takes it out of the tab order. In a `FieldGroup` the fields stack 12px apart.',
			example: { Component: States, code: states },
		},
		{
			title: 'Controlled',
			text: '`edit` and `onEditChange` hold the editing state: an app button starts an edit and the input takes focus. `onEditChange` reports why editing started or ended (`preview-focus`, `preview-press`, `edit-press`, `invalid`, `enter-key`, `submit-press`, `blur`, `escape-key`, `cancel-press`).',
			example: { Component: Controlled, code: controlled },
		},
	],
	design: `- The box is the Field's: a 1px border at rest, the hover fill under the pointer (an invitation to click), the neutral foreground/40 border while editing, danger while invalid, half opacity while disabled. The preview and the input sit in the same place, so the swap moves nothing.
- The preview is one line, ellipsized; an empty value shows the placeholder in the muted color.
- The pencil, check and × are the control frame's glyph buttons (FF's combobox field buttons), 2px apart; the last one sits 4px closer to the edge. Pressing the check or × keeps focus in the input, so leaving the field never saves before the press lands.
- The input stays in the page while hidden: the label points at it from the server's HTML on.
- In a form only the saved value submits, under \`name\`, through a field of its own; the text being edited never does. A \`required\` field left empty stops the submit, starts an edit and shows the browser's message under the box.
- With \`controls={false}\` the preview is the button: a tab stop named \`Edit <label>\`, where Enter or Space edits (in every \`activationMode\` but \`none\`), and focus comes back to it after a save or a cancel.`,
	api: [
		{
			name: 'Editable',
			description:
				"Glaze's `Field` props on the root (`disabled`, `invalid`, `success`, `size`, `reserveMessage`, `styles` and the `<div>`'s attributes), and these.",
			props: [
				{ name: 'label', type: 'string', description: "The field's name." },
				{
					name: 'name',
					type: 'string',
					description:
						'The name the saved value submits under; the text being edited never submits.',
				},
				{
					name: 'value',
					type: 'string',
					description: 'The saved value, for a controlled field.',
				},
				{
					name: 'defaultValue',
					type: 'string',
					description: 'The saved value it starts with.',
				},
				{
					name: 'onValueChange',
					type: '(value: string, details: { reason }) => void',
					description:
						'A save changed the value: `enter-key`, `submit-press` or `blur`.',
				},
				{
					name: 'edit',
					type: 'boolean',
					description: 'Whether it is editing, for a controlled field.',
				},
				{
					name: 'onEditChange',
					type: '(edit: boolean, details: { reason }) => void',
					description: 'Editing started or ended, and why.',
				},
				{
					name: 'placeholder',
					type: 'string | { edit: string; preview: string }',
					description: 'The text shown while there is no value.',
				},
				{
					name: 'activationMode',
					type: "'focus' | 'click' | 'dblclick' | 'none'",
					default: "'focus'",
					description: 'What starts an edit from the preview.',
				},
				{
					name: 'submitMode',
					type: "'enter' | 'blur' | 'both' | 'none'",
					default: "'both'",
					description:
						'Whether leaving the field saves (`blur`, `both`) or cancels.',
				},
				{
					name: 'selectOnFocus',
					type: 'boolean',
					default: 'true',
					description: 'Selects the text when the input takes focus.',
				},
				{
					name: 'description',
					type: 'string',
					description: 'Helper text under the field.',
				},
				{
					name: 'error',
					type: 'string',
					description: 'Shows the field as invalid with this message.',
				},
				{
					name: 'icon',
					type: 'IconComponent',
					description: 'A leading glyph inside the box.',
				},
				{
					name: 'readOnly',
					type: 'boolean',
					description: 'Shows the value without letting it be edited.',
				},
				{
					name: 'controls',
					type: 'boolean',
					default: 'true',
					description:
						'Draws the pencil, check and × buttons. Without them the preview is the button: Enter or Space edits, focus comes back to it.',
				},
				{
					name: 'labels',
					type: '{ edit?: string; submit?: string; cancel?: string }',
					description:
						"The buttons' names: `Edit <label>`, `Save` and `Cancel` by default.",
				},
			],
		},
	],
	source: source0,
}

export default page
