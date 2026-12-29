import type { JSX } from '@solidjs/web'

import {
	Field,
	FieldDescription,
	FieldError,
	FieldGroup,
	FieldLabel,
} from '@celados/glaze/field'
import { IconX } from '@celados/glaze/icons'
import {
	ControlFrame,
	FrameAction,
	FrameTick,
} from '@celados/glaze/primitives/control-frame'
import { controlFrameStyle } from '@celados/glaze/stylex/control-frame'
import { useFieldControl } from '@ui-sdk/solid/field'
import { createSignal, merge, omit } from 'solid-js'

import { DemoColumn } from '../previews/demo-column'
import { Readout } from './input-story'

// "Composed from the layers", the proof of the control frame primitive
// (docs/ui-sdk-migration/utilisation-layer.md, "Control frame"): a control an
// app builds itself, a plain `<input>` joined to the field with UI SDK's
// `useFieldControl`, drawn in the public `ControlFrame` with a `FrameAction`
// and the field's `FrameTick`, imported through the package subpaths only. It
// sits in Glaze's pre-bound `Field` with a label, a description, an error and
// the success line. tests/storybook/field.spec.ts checks its names,
// descriptions and states.

/** An app's own text control in the Fluid box, with a Clear action. */
function HandleInput(
	props: JSX.InputHTMLAttributes<HTMLInputElement> & {
		value: string
		onValue: (value: string) => void
	},
) {
	const field = useFieldControl()
	const look = controlFrameStyle()
	let element: HTMLInputElement | undefined
	// UI SDK's custom-control recipe (components/field.md, "Custom Controls"):
	// the field's id, name, ARIA and state merge into the input's props.
	const input = merge(omit(props, 'value', 'onValue'), look.control(), {
		'data-slot': 'handle-input',
		// The control the frame draws and focuses.
		'data-frame-control': '',
		ref: (el: HTMLInputElement) => (element = el),
		get value() {
			return props.value
		},
		onInput: (event: InputEvent & { currentTarget: HTMLInputElement }) =>
			props.onValue(event.currentTarget.value),
	})
	const control = field ? field.props(input) : input
	return (
		<ControlFrame {...look.frame()} locked={!!field?.disabled()}>
			<input {...control} />
			<FrameTick {...look.tick()} path={look.tickPath()} />
			<FrameAction
				{...look.action()}
				aria-label="Clear"
				onClick={() => {
					props.onValue('')
					element?.focus()
				}}
			>
				<IconX aria-hidden="true" {...look.actionIcon()} />
			</FrameAction>
		</ControlFrame>
	)
}

export function FieldComposed() {
	const [handle, setHandle] = createSignal('ada')
	const [taken, setTaken] = createSignal('admin')
	const [locked, setLocked] = createSignal('ada')
	const free = () => taken() !== 'admin'
	return (
		<DemoColumn width={360}>
			<FieldGroup>
				<Field name="handle" success={handle().length >= 3}>
					<FieldLabel>Handle</FieldLabel>
					<HandleInput value={handle()} onValue={setHandle} />
					<FieldDescription>Three letters or more.</FieldDescription>
				</Field>
				<Field name="taken" invalid={!free() || undefined}>
					<FieldLabel>Taken handle</FieldLabel>
					<HandleInput value={taken()} onValue={setTaken} />
					<FieldDescription>Shown on your profile.</FieldDescription>
					<FieldError match={!free()}>That handle is taken.</FieldError>
				</Field>
				<Field name="locked" disabled>
					<FieldLabel>Locked handle</FieldLabel>
					<HandleInput value={locked()} onValue={setLocked} />
				</Field>
				<Readout name="handle">{handle()}</Readout>
			</FieldGroup>
		</DemoColumn>
	)
}
