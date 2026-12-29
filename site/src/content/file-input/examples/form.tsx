import { Field, FieldLabel } from '@celados/glaze/field'
import { FileInput } from '@celados/glaze/file-input'
import { button } from '@celados/glaze/stylex/button'
import { colors, typography } from '@celados/glaze/tokens.stylex'
import * as stylex from '@stylexjs/stylex'
import { createSignal, Show } from 'solid-js'

const s = stylex.create({
	form: {
		width: 400,
		maxWidth: '100%',
		display: 'flex',
		flexDirection: 'column',
		gap: 12,
	},
	actions: { display: 'flex', gap: 8 },
	note: {
		margin: 0,
		color: colors.mutedForeground,
		fontSize: typography.fontSize3,
	},
})

export default function FileInputForm() {
	const [sent, setSent] = createSignal<string[]>([])
	return (
		<form
			{...stylex.props(s.form)}
			onSubmit={(event) => {
				event.preventDefault()
				const files = new FormData(event.currentTarget).getAll('attachments')
				setSent(files.map((file) => (file instanceof File ? file.name : '')))
			}}
			onReset={() => setSent([])}
		>
			<Field>
				<FieldLabel>Attachments</FieldLabel>
				<FileInput multiple name="attachments" required />
			</Field>
			<div {...stylex.props(s.actions)}>
				<button type="submit" {...button({ variant: 'primary' })}>
					Send
				</button>
				<button type="reset" {...button({ variant: 'secondary' })}>
					Reset
				</button>
			</div>
			<Show when={sent().length}>
				<p {...stylex.props(s.note)}>Sent: {sent().join(', ')}</p>
			</Show>
		</form>
	)
}
