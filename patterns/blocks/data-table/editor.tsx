import type { JSX } from '@solidjs/web'

import { Checkbox } from '@celados/glaze/checkbox'
import {
	Menu,
	MenuContent,
	MenuRadioGroup,
	MenuRadioItem,
	MenuTrigger,
} from '@celados/glaze/menu'
import { input } from '@celados/glaze/stylex/input'
import { touch } from '@celados/glaze/touch'
import * as stylex from '@stylexjs/stylex'
import { createEffect, createSignal, For, Match, Switch } from 'solid-js'

import type { DataTableEditor, DataTableSelectOption } from './table'

import { dataTableStyles as s } from './styles'

// Editable cells (slice 3). The editor is the cell itself, always there: a
// bare field over the cell's padding (text, number), a menu trigger the
// row's height (select), or the box (checkbox). Editors take no tab stop of
// their own: the rows hold the table's one tab stop, Enter on a row goes to
// its first editor, and Tab / Shift+Tab move between the row's editors.

/** Marks an editor control, so the row can find its editors. */
export const EDITOR_ATTR = 'data-cell-editor'

const optionOf = (o: DataTableSelectOption) =>
	typeof o === 'string' ? { value: o, label: o } : o

/** Enter or Escape leaves the editor for its row, where the arrows go on. */
const backToRow = (el: HTMLElement) =>
	el.closest<HTMLElement>('tr[tabindex]')?.focus({ preventScroll: true })

/** Tab moves to the next editor in the row; past the last, it goes on as usual. */
function tabWithinRow(event: KeyboardEvent, el: HTMLElement) {
	if (event.key !== 'Tab' || event.altKey || event.metaKey || event.ctrlKey)
		return false
	const row = el.closest('tr')
	if (!row) return false
	const editors = [...row.querySelectorAll<HTMLElement>(`[${EDITOR_ATTR}]`)]
	const next = editors[editors.indexOf(el) + (event.shiftKey ? -1 : 1)]
	if (!next) return false
	event.preventDefault()
	next.focus()
	return true
}

export type CellEditorProps = {
	editor: DataTableEditor
	value: unknown
	/** The column's name, for the control's accessible name. */
	label: string
	/** The column's own rendering of the value, shown by the select trigger. */
	display?: JSX.Element
	onCommit: (value: unknown) => void
}

export function CellEditor(props: CellEditorProps) {
	const type = () =>
		typeof props.editor === 'string' ? props.editor : props.editor.type
	return (
		<Switch>
			<Match when={type() === 'checkbox'}>
				<span {...stylex.props(s.selectHit)}>
					<Checkbox
						{...{ [EDITOR_ATTR]: '' }}
						tabindex={-1}
						aria-label={props.label}
						checked={props.value === true}
						onCheckedChange={(checked) => props.onCommit(checked === true)}
						onKeyDown={(e: KeyboardEvent) => {
							const el = e.currentTarget as HTMLElement
							if (e.key === 'Escape' || e.key === 'Enter') {
								e.preventDefault()
								e.stopPropagation()
								backToRow(el)
							} else tabWithinRow(e, el)
						}}
					/>
				</span>
			</Match>
			<Match when={type() === 'select'}>
				<SelectEditor {...props} />
			</Match>
			<Match when={true}>
				<FieldEditor {...props} number={type() === 'number'} />
			</Match>
		</Switch>
	)
}

const text = (value: unknown) =>
	value === null || value === undefined ? '' : String(value)

/**
 * Text and numbers: the field writes on Enter or when it loses focus; Escape
 * puts back what was there. A number that doesn't parse is put back too.
 */
function FieldEditor(props: CellEditorProps & { number: boolean }) {
	let cancelled = false
	let original = ''
	let field: HTMLInputElement | undefined
	// The data's value reaches the field only while nobody is typing in it: a
	// live query replacing the rows never takes the text being edited.
	createEffect(
		() => text(props.value),
		(value) => {
			if (field && document.activeElement !== field) field.value = value
		},
	)
	const commit = (el: HTMLInputElement) => {
		const raw = el.value
		if (raw === original) return
		let value: unknown = raw
		if (props.number) {
			const trimmed = raw.trim()
			value = trimmed === '' ? null : Number(trimmed)
			if (value !== null && !Number.isFinite(value)) {
				el.value = original
				return
			}
		}
		props.onCommit(value)
		// The field shows what the data holds: a rejected or reshaped edit
		// doesn't leave the typed text behind. The data arrives in a microtask.
		queueMicrotask(() => {
			if (document.activeElement !== el) el.value = text(props.value)
		})
	}
	return (
		<input
			{...{ [EDITOR_ATTR]: '' }}
			type="text"
			inputmode={props.number ? 'decimal' : undefined}
			tabindex={-1}
			aria-label={props.label}
			// No `value` prop: a spread re-applies every prop when any changes,
			// which would put the data's text over what is being typed. The
			// effect above writes it instead.
			ref={field}
			onFocus={(e) => {
				cancelled = false
				original = e.currentTarget.value
			}}
			onBlur={(e) => {
				if (!cancelled) commit(e.currentTarget)
			}}
			onKeyDown={(e) => {
				const el = e.currentTarget
				if (e.key === 'Enter' && !e.isComposing) {
					e.preventDefault()
					commit(el)
					original = el.value
					backToRow(el)
				} else if (e.key === 'Escape') {
					e.preventDefault()
					e.stopPropagation()
					cancelled = true
					el.value = original
					backToRow(el)
				} else if (tabWithinRow(e, el)) {
					// Focus moved: blur commits.
				}
			}}
			{...input({}, s.cellField)}
		/>
	)
}

/** A menu of the column's options, opened from a trigger the cell's size. */
function SelectEditor(props: CellEditorProps) {
	const [open, setOpen] = createSignal(false)
	const options = () =>
		typeof props.editor === 'object' ? props.editor.options.map(optionOf) : []
	// Options are strings; a column of numbers or booleans gets its own type back.
	const valueOf = (key: string): unknown =>
		typeof props.value === 'number'
			? Number(key)
			: typeof props.value === 'boolean'
				? key === 'true'
				: key
	const current = () => options().find((o) => o.value === props.value)
	const view = {
		get open() {
			return open()
		},
	}
	return (
		<Menu open={open()} onOpenChange={setOpen}>
			<MenuTrigger
				render={(trigger) => (
					<button
						{...trigger}
						{...{ [EDITOR_ATTR]: '' }}
						type="button"
						tabindex={-1}
						aria-label={`${props.label}: ${current()?.label ?? text(props.value)}`}
						onKeyDown={(e: KeyboardEvent) => {
							// The trigger's own keys (ArrowDown, Enter, Space open it) first.
							const own = (trigger as { onKeyDown?: unknown }).onKeyDown
							if (typeof own === 'function')
								(own as (event: KeyboardEvent) => void)(e)
							else if (Array.isArray(own))
								(own[0] as (data: unknown, event: KeyboardEvent) => void)(
									own[1],
									e,
								)
							if (e.defaultPrevented) return
							const el = e.currentTarget as HTMLElement
							if (e.key === 'Escape' && !open()) {
								e.preventDefault()
								e.stopPropagation()
								backToRow(el)
							} else tabWithinRow(e, el)
						}}
						{...stylex.props(
							touch.target,
							s.cellField,
							s.cellFieldButton,
							view.open && s.cellFieldFocus,
						)}
					>
						<span {...stylex.props(s.cellFieldText)}>
							{props.display ?? current()?.label ?? text(props.value)}
						</span>
					</button>
				)}
			/>
			<MenuContent align="start" sideOffset={2}>
				<MenuRadioGroup
					value={text(props.value)}
					onValueChange={(key) => {
						if (key !== text(props.value)) props.onCommit(valueOf(key))
					}}
				>
					<For each={options()}>
						{(option) => (
							<MenuRadioItem
								value={option.value}
								label={option.label}
								closeOnSelect
							/>
						)}
					</For>
				</MenuRadioGroup>
			</MenuContent>
		</Menu>
	)
}
