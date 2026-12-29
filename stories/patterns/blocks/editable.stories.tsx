import type { Meta } from 'storybook-solidjs-vite'

import { Button } from '@celados/glaze/button'
import {
	Field,
	FieldControl,
	FieldGroup,
	FieldLabel,
} from '@celados/glaze/field'
import { IconFolder } from '@celados/glaze/icons'
import { createSignal } from 'solid-js'

import { Editable } from '../../../patterns/blocks/editable'
import { inputStory, Readout } from '../../fluid/input-story'

// Editable (patterns/blocks/editable): text edited in place on Glaze's Field
// and control frame with UI SDK's Input and Button. Every state of the deleted
// library Editable's stories (0b602f58^ stories/fluid/editable.stories.tsx),
// in its 288px column; "Root Provider" is now "Controlled", the `value` and
// `edit` props driven from outside. The site's page shows the same sections
// (site/src/content/patterns/editable).
const meta = { title: 'Patterns/Blocks/Editable' } satisfies Meta

export default meta

/** Enter saves, Escape restores; the readout tracks the value, saves and cancels. */
export const Default = inputStory('editable', 'default', () => {
	const [value, setValue] = createSignal('Design studio')
	const [saved, setSaved] = createSignal(0)
	const [cancelled, setCancelled] = createSignal(0)
	return (
		<>
			<Editable
				label="Workspace name"
				name="workspace"
				value={value()}
				onValueChange={(next) => {
					setValue(next)
				}}
				onEditChange={(edit, details) => {
					if (edit) return
					if (
						details.reason === 'escape-key' ||
						details.reason === 'cancel-press'
					)
						setCancelled((n) => n + 1)
					else setSaved((n) => n + 1)
				}}
				description="Enter saves, Escape restores."
			/>
			<Readout name="editable">
				{value()} · saved {saved()} · cancelled {cancelled()}
			</Readout>
		</>
	)
})

/** No value: the placeholder in the preview, beside a leading glyph. */
export const Placeholder = inputStory('editable', 'placeholder', () => (
	<Editable label="Nickname" placeholder="Add a nickname" icon={IconFolder} />
))

/** A single click does nothing; a double click edits. Enter alone saves. */
export const DoubleClick = inputStory('editable', 'double-click', () => (
	<Editable
		label="Project"
		defaultValue="Glaze"
		activationMode="dblclick"
		submitMode="enter"
		description="Double-click to rename."
	/>
))

/** Two editables under a plain field in a FieldGroup; the last one succeeded. */
export const InGroup = inputStory('editable', 'in-group', () => (
	<FieldGroup>
		<Field>
			<FieldLabel>Name</FieldLabel>
			<FieldControl defaultValue="Ada Lovelace" />
		</Field>
		<Editable label="Title" defaultValue="Analyst" />
		<Editable label="Team" defaultValue="Engines" success />
	</FieldGroup>
))

export const Invalid = inputStory('editable', 'invalid', () => (
	<Editable
		label="Slug"
		defaultValue="design studio"
		error="Use lowercase letters and dashes."
	/>
))

export const ReadOnly = inputStory('editable', 'read-only', () => (
	<Editable label="Workspace ID" defaultValue="ws_8f2c" readOnly />
))

export const Disabled = inputStory('editable', 'disabled', () => (
	<Editable label="Workspace name" defaultValue="Design studio" disabled />
))

/** One placeholder at rest, another while editing. */
export const TwoStatePlaceholder = inputStory(
	'editable',
	'placeholders',
	() => {
		const [saved, setSaved] = createSignal('none')
		return (
			<>
				<Editable
					label="Name"
					placeholder={{ edit: 'Type a name', preview: 'No name yet' }}
					onValueChange={(next) => {
						setSaved(next)
					}}
				/>
				<Readout name="editable">{saved()}</Readout>
			</>
		)
	},
)

/** `value` and `edit` held by the app: a button outside starts the edit. */
export const Controlled = inputStory('editable', 'controlled', () => {
	const [value, setValue] = createSignal('Draft')
	const [edit, setEdit] = createSignal(false)
	return (
		<>
			<Button
				label="Edit from outside"
				variant="secondary"
				onClick={() => {
					setEdit(true)
				}}
			/>
			<Editable
				label="Title"
				value={value()}
				onValueChange={(next) => {
					setValue(next)
				}}
				edit={edit()}
				onEditChange={(next) => {
					setEdit(next)
				}}
			/>
			<Readout name="editable">{edit() ? 'editing' : value()}</Readout>
		</>
	)
})

/**
 * Without the buttons the preview is the button: Tab reaches it, Enter or
 * Space edits (a double click too, in the second), and focus comes back to it.
 */
export const NoControls = inputStory('editable', 'no-controls', () => {
	const [log, setLog] = createSignal<string[]>([])
	return (
		<>
			<FieldGroup>
				<Editable
					label="Display name"
					defaultValue="Ada"
					controls={false}
					onEditChange={(edit, details) => {
						setLog((all) => [
							...all,
							`${edit ? 'start' : 'end'} ${details.reason}`,
						])
					}}
				/>
				<Editable
					label="Handle"
					defaultValue="ada"
					controls={false}
					activationMode="dblclick"
				/>
			</FieldGroup>
			<Readout name="editable">{log().join(', ')}</Readout>
		</>
	)
})

/**
 * In a form only the saved value submits. An empty required field starts an
 * edit on submit and shows the browser's message under it.
 */
export const InForm = inputStory('editable', 'in-form', () => {
	const [sent, setSent] = createSignal('nothing yet')
	return (
		<form
			onSubmit={(event) => {
				event.preventDefault()
				const data = new FormData(event.currentTarget)
				setSent(
					[...data.entries()]
						.map(([key, value]) => `${key}=${String(value)}`)
						.join('&'),
				)
			}}
		>
			<FieldGroup>
				<Editable
					label="Workspace name"
					name="workspace"
					defaultValue="Design studio"
				/>
				<Editable label="Slug" name="slug" required placeholder="Add a slug" />
				<Button type="submit" label="Create workspace" />
			</FieldGroup>
			<Readout name="editable" label="Submitted">
				{sent()}
			</Readout>
		</form>
	)
})
