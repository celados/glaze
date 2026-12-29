import {
	Field,
	FieldControl,
	FieldError,
	FieldGroup,
	FieldLabel,
} from '@celados/glaze/field'
import * as stylex from '@stylexjs/stylex'
import { createSignal, For, Show } from 'solid-js'

// Messages from a form library or a schema validator: collapse duplicates.
const issues = [
	{ message: 'At least 8 characters' },
	{ message: 'At least 8 characters' },
	{ message: 'One number' },
]
const messages = [...new Set(issues.map((issue) => issue.message))]

const s = stylex.create({ column: { width: 384, maxWidth: '100%' } })

export default function FieldAppErrors() {
	const [taken, setTaken] = createSignal<string | null>('That handle is taken')
	return (
		<div {...stylex.props(s.column)}>
			<FieldGroup>
				<Field name="handle" invalid={taken() ? true : undefined}>
					<FieldLabel>Handle</FieldLabel>
					<FieldControl defaultValue="ada" onInput={() => setTaken(null)} />
					<Show when={taken()}>
						{(message) => <FieldError match>{message()}</FieldError>}
					</Show>
				</Field>
				<Field name="password" invalid>
					<FieldLabel>Password</FieldLabel>
					<FieldControl type="password" defaultValue="abc" />
					<For each={messages}>
						{(message) => <FieldError match>{message}</FieldError>}
					</For>
				</Field>
			</FieldGroup>
		</div>
	)
}
