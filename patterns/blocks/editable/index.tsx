import type { IconComponent } from '@celados/glaze/primitives/icon'

import {
	Field,
	FieldDescription,
	FieldError,
	FieldLabel,
	type FieldProps,
} from '@celados/glaze/field'
import { IconCheck, IconPencil, IconX } from '@celados/glaze/icons'
import {
	ControlFrame,
	FrameAction,
	FrameTick,
} from '@celados/glaze/primitives/control-frame'
import { controlFrameStyle } from '@celados/glaze/stylex/control-frame'
import { dynamic } from '@solidjs/web'
import * as stylex from '@stylexjs/stylex'
import { Input } from '@ui-sdk/solid/input'
import {
	createEffect,
	createSignal,
	createUniqueId,
	omit,
	Show,
	untrack,
} from 'solid-js'

import { editableStyles as s } from './styles'

/** What starts an edit from the preview. */
export type EditableActivationMode = 'focus' | 'click' | 'dblclick' | 'none'
/** What saves an edit besides Enter and the save button. */
export type EditableSubmitMode = 'enter' | 'blur' | 'both' | 'none'

/** Why an edit was saved: Enter, the save button, or focus leaving the field. */
export type EditableValueChangeReason = 'enter-key' | 'submit-press' | 'blur'

/** Why editing started or ended. */
export type EditableEditChangeReason =
	| 'preview-focus'
	| 'preview-press'
	| 'edit-press'
	| EditableValueChangeReason
	| 'escape-key'
	| 'cancel-press'
	| 'invalid'

type EditableOwn = {
	/** The field's name, on the label and the input's accessible name. */
	label: string
	/**
	 * The name the saved value submits under in a form. Only the saved value
	 * submits, never the text being edited.
	 */
	name?: string
	/** Keeps the label for assistive technology without drawing it. */
	labelHidden?: boolean
	/** Helper text under the field. */
	description?: string
	/** An error the app decides: the field shows as invalid with this message. */
	error?: string
	/** A leading glyph inside the box; it wakes with the box. */
	icon?: IconComponent
	/** The saved value, for a controlled field. */
	value?: string
	/** The saved value it starts with. */
	defaultValue?: string
	/**
	 * Called when an edit is saved with a new value (Enter, the save button, or
	 * focus leaving the field in `submitMode` blur or both). A save that changes
	 * nothing does not call it; `onEditChange` reports every save.
	 */
	onValueChange?: (
		value: string,
		details: { reason: EditableValueChangeReason },
	) => void
	/** Whether the field is editing, for a controlled field. */
	edit?: boolean
	/** Whether it starts editing. */
	defaultEdit?: boolean
	/**
	 * Called when editing starts or ends, with the reason: a start, a save, a
	 * cancel (`escape-key`, `cancel-press`), or `blur` when focus left the field
	 * (a save in `submitMode` blur or both, a cancel otherwise). Setting `edit`
	 * from outside focuses the input.
	 */
	onEditChange?: (
		edit: boolean,
		details: { reason: EditableEditChangeReason },
	) => void
	/**
	 * The text shown while there is no value: one for both states, or
	 * `{ edit, preview }` for the input and the preview apart.
	 */
	placeholder?: string | { edit: string; preview: string }
	/**
	 * What starts an edit from the preview: focusing it (Tab or a press), a
	 * click, a double click, or only the edit button.
	 * @default 'focus'
	 */
	activationMode?: EditableActivationMode
	/**
	 * What saves besides Enter and the save button: focus leaving the field
	 * (`blur`, `both`). Otherwise focus leaving the field cancels.
	 * @default 'both'
	 */
	submitMode?: EditableSubmitMode
	/**
	 * Selects the text when the input takes focus.
	 * @default true
	 */
	selectOnFocus?: boolean
	/** Shows the value without letting it be edited. */
	readOnly?: boolean
	/**
	 * Marks the field required (the label's asterisk, native validation of the
	 * saved value). A form submitted while it is empty starts an edit and shows
	 * the browser's message under the field.
	 */
	required?: boolean
	/** The longest value the input takes. */
	maxLength?: number
	/**
	 * Draws the edit, save and cancel buttons. Without them the preview is the
	 * button (named like the pencil; Enter or Space edits) and takes focus back
	 * after a save or a cancel.
	 * @default true
	 */
	controls?: boolean
	/**
	 * The buttons' names: `Edit <label>`, `Save` and `Cancel` by default. `edit`
	 * also names the preview while the controls are hidden.
	 */
	labels?: { edit?: string; submit?: string; cancel?: string }
}

/**
 * Glaze's `Field` props (`name`, `disabled`, `invalid`, `success`, `size`,
 * `reserveMessage`, `styles` and the `<div>`'s own attributes) on the root, and
 * Editable's own.
 */
export type EditableProps = Omit<
	FieldProps,
	keyof EditableOwn | 'children' | 'orientation'
> &
	EditableOwn

const own = [
	'label',
	'name',
	'labelHidden',
	'description',
	'error',
	'icon',
	'value',
	'defaultValue',
	'onValueChange',
	'edit',
	'defaultEdit',
	'onEditChange',
	'placeholder',
	'activationMode',
	'submitMode',
	'selectOnFocus',
	'readOnly',
	'required',
	'maxLength',
	'controls',
	'labels',
] as const

/**
 * Text edited in place, on Glaze's Field and control frame with UI SDK's Input
 * and Button: at rest the value reads as text in the field's box, the box
 * lights under the pointer, and editing darkens its border like a focused
 * field. Focusing the preview (or a click, a double click: `activationMode`)
 * or the pencil starts an edit; Enter or the check saves, Escape or the × puts
 * the value back, and leaving the field saves (`submitMode`). After a save or a
 * cancel, focus returns to the pencil (to the preview without `controls`). In a
 * form only the saved value submits, through a field of its own (`name`).
 */
export function Editable(props: EditableProps) {
	const rest = omit(props, ...own)
	const [innerValue, setInnerValue] = createSignal(
		untrack(() => props.defaultValue ?? ''),
	)
	const [innerEdit, setInnerEdit] = createSignal(
		untrack(() => props.defaultEdit ?? false),
	)
	const value = () => props.value ?? innerValue()
	const editing = () => props.edit ?? innerEdit()
	// The input's text: the saved value again each time editing starts or ends
	// (or the value changes), typing in between.
	const [draft, setDraft] = createSignal(() => {
		editing()
		return value()
	})

	let input: HTMLInputElement | undefined
	let editTrigger: HTMLButtonElement | undefined
	let preview: HTMLSpanElement | undefined
	let formField: HTMLInputElement | undefined
	// Set by a save or cancel from inside the field: focus goes to the pencil.
	let returnFocus = false
	// Set while focus is put back on the preview: that focus starts no edit.
	let restoring = false
	// Set by a save that changed the value: the form field announces it.
	let saved = false

	const interactive = () => !props.disabled && !props.readOnly
	const setEditing = (next: boolean, reason: EditableEditChangeReason) => {
		if (editing() === next) return
		if (props.edit === undefined) setInnerEdit(next)
		props.onEditChange?.(next, { reason })
	}
	const start = (reason: EditableEditChangeReason) => {
		if (interactive()) setEditing(true, reason)
	}
	const submit = (reason: EditableValueChangeReason, refocus: boolean) => {
		const next = draft()
		returnFocus = refocus
		if (next !== value()) {
			saved = true
			if (props.value === undefined) setInnerValue(next)
			props.onValueChange?.(next, { reason })
		}
		setEditing(false, reason)
	}
	const cancel = (reason: EditableEditChangeReason, refocus: boolean) => {
		returnFocus = refocus
		setEditing(false, reason)
	}

	const submitMode = () => props.submitMode ?? 'both'
	const activation = () => props.activationMode ?? 'focus'
	const controls = () => props.controls !== false
	// Without the pencil the preview stands in for it: a named button.
	const previewButton = () => !controls() && activation() !== 'none'

	let mounted = false
	createEffect(editing, (on) => {
		if (mounted) {
			if (on) input?.focus()
			else if (returnFocus && controls()) editTrigger?.focus()
			else if (returnFocus && previewButton()) {
				restoring = true
				preview?.focus()
				restoring = false
			}
		}
		mounted = true
		returnFocus = false
	})
	// A save the user made: the form field fires `change` like a native one, so
	// the Field reads its validity again (an error shown on submit clears).
	createEffect(value, () => {
		if (!saved) return
		saved = false
		formField?.dispatchEvent(new Event('change', { bubbles: true }))
	})

	const placeholder = (state: 'edit' | 'preview') => {
		const text = props.placeholder
		return typeof text === 'string' ? text : text?.[state]
	}
	const cf = controlFrameStyle()
	const valueId = `editable-${createUniqueId()}`
	const Glyph = dynamic(() => props.icon)

	return (
		<Field
			{...rest}
			invalid={props.error || props.invalid ? true : props.invalid}
		>
			<FieldLabel visuallyHidden={props.labelHidden}>{props.label}</FieldLabel>
			<ControlFrame
				{...cf.frame()}
				locked={!interactive()}
				onFocusOut={(event) => {
					// Focus left the field (not to its own buttons) while editing.
					// Not when the element losing it is one this swap just hid (the
					// preview, the pencil), nor when the window lost focus.
					if (!editing() || !document.hasFocus()) return
					const left = event.target
					if (left instanceof HTMLElement && left.hidden) return
					const next = event.relatedTarget
					if (next instanceof Node && event.currentTarget.contains(next)) return
					const mode = submitMode()
					if (mode === 'blur' || mode === 'both') submit('blur', false)
					else cancel('blur', false)
				}}
			>
				<Show when={props.icon}>
					<Glyph aria-hidden="true" {...cf.icon()} />
				</Show>
				<span
					ref={(element: HTMLSpanElement) => {
						preview = element
					}}
					hidden={editing()}
					tabindex={
						interactive() &&
						!editing() &&
						(activation() === 'focus' || previewButton())
							? 0
							: undefined
					}
					role={previewButton() ? 'button' : undefined}
					aria-label={
						previewButton()
							? (props.labels?.edit ?? `Edit ${props.label}`)
							: undefined
					}
					aria-describedby={previewButton() ? valueId : undefined}
					aria-disabled={previewButton() && !interactive() ? 'true' : undefined}
					data-frame-control={editing() ? undefined : ''}
					data-placeholder-shown={value() ? undefined : ''}
					data-readonly={props.readOnly ? '' : undefined}
					data-disabled={props.disabled ? '' : undefined}
					data-invalid={props.error || props.invalid ? '' : undefined}
					onFocus={() => {
						if (activation() === 'focus' && !restoring) start('preview-focus')
					}}
					onKeyDown={(event) => {
						if (!previewButton()) return
						if (event.key === 'Enter' || event.key === ' ') {
							event.preventDefault()
							start('preview-press')
						}
					}}
					onClick={() => {
						if (activation() === 'click') start('preview-press')
					}}
					onDblClick={() => {
						if (activation() === 'dblclick') start('preview-press')
					}}
					{...cf.control(s.preview)}
				>
					<span id={valueId}>{value() || placeholder('preview')}</span>
				</span>
				<Input
					ref={(element: HTMLInputElement) => {
						input = element
					}}
					hidden={!editing()}
					data-frame-control={editing() ? '' : undefined}
					value={draft()}
					onValueChange={(next) => {
						setDraft(next)
					}}
					placeholder={placeholder('edit')}
					readonly={props.readOnly}
					// The hidden-with-CSS form field below owns native `required`
					// validation (a `hidden` input cannot take browser validation focus);
					// `aria-required` stays constant so Field marks the label at rest too
					// and never re-syncs control attrs on edit toggle.
					aria-required={props.required ? 'true' : undefined}
					maxlength={props.maxLength}
					onFocus={(event) => {
						if (props.selectOnFocus !== false) event.currentTarget.select()
					}}
					onKeyDown={(event) => {
						if (event.isComposing) return
						if (event.key === 'Enter') {
							event.preventDefault()
							submit('enter-key', true)
						} else if (event.key === 'Escape') {
							event.preventDefault()
							cancel('escape-key', true)
						}
					}}
					{...cf.control(s.hideable)}
				/>
				{/* What a form submits and validates: the saved value, never the
				draft. Kept out of sight but focusable, so the Field can focus it
				when a submit finds it invalid; that focus starts an edit. */}
				<input
					ref={(element: HTMLInputElement) => {
						formField = element
					}}
					name={props.name}
					value={value()}
					required={props.required}
					readonly={props.readOnly}
					disabled={props.disabled}
					tabindex={-1}
					aria-hidden="true"
					onFocus={() => {
						if (editing()) input?.focus()
						else start('invalid')
					}}
					{...stylex.attrs(s.formField)}
				/>
				<Show when={controls()}>
					<span {...stylex.attrs(s.triggers)}>
						<FrameAction
							ref={(element: HTMLButtonElement) => {
								editTrigger = element
							}}
							hidden={editing()}
							aria-label={props.labels?.edit ?? `Edit ${props.label}`}
							onClick={() => {
								start('edit-press')
							}}
							{...cf.action(s.trigger)}
						>
							<IconPencil aria-hidden="true" {...cf.actionIcon()} />
						</FrameAction>
						<FrameAction
							hidden={!editing()}
							aria-label={props.labels?.submit ?? 'Save'}
							// The input keeps focus: no blur save before the press.
							onMouseDown={(event) => {
								event.preventDefault()
							}}
							onClick={() => {
								submit('submit-press', true)
							}}
							{...cf.action(s.trigger, s.inner)}
						>
							<IconCheck aria-hidden="true" {...cf.actionIcon()} />
						</FrameAction>
						<FrameAction
							hidden={!editing()}
							aria-label={props.labels?.cancel ?? 'Cancel'}
							onMouseDown={(event) => {
								event.preventDefault()
							}}
							onClick={() => {
								cancel('cancel-press', true)
							}}
							{...cf.action(s.trigger)}
						>
							<IconX aria-hidden="true" {...cf.actionIcon()} />
						</FrameAction>
					</span>
				</Show>
				<FrameTick {...cf.tick()} path={cf.tickPath()} />
			</ControlFrame>
			<Show when={props.description}>
				{(text) => <FieldDescription>{text()}</FieldDescription>}
			</Show>
			{/* The app's error, else the browser's message once a submit finds the
			saved value invalid. */}
			<Show when={props.error} fallback={<FieldError />}>
				{(text) => <FieldError match>{text()}</FieldError>}
			</Show>
		</Field>
	)
}
