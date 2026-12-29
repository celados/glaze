import {
	Field,
	FieldControl,
	FieldError,
	FieldLabel,
} from '@celados/glaze/field'
import { colors } from '@celados/glaze/tokens.stylex'
import * as stylex from '@stylexjs/stylex'
import { createSignal } from 'solid-js'

const s = stylex.create({
	column: {
		display: 'flex',
		flexDirection: 'column',
		width: 288,
		maxWidth: '100%',
	},
	below: { margin: 0, fontSize: 13, color: colors.mutedForeground },
})

export default function FieldSuccess() {
	const [code, setCode] = createSignal('')
	const error = () =>
		code() && code().length < 7 ? 'Invite codes are 7 characters' : undefined
	return (
		<div {...stylex.attrs(s.column)}>
			<Field
				name="invite"
				reserveMessage
				success={code().length === 7}
				invalid={error() ? true : undefined}
			>
				<FieldLabel>Invite code</FieldLabel>
				<FieldControl
					placeholder="ABC-123"
					maxlength={7}
					value={code()}
					onInput={(event) => setCode(event.currentTarget.value)}
				/>
				<FieldError match={!!error()}>{error()}</FieldError>
			</Field>
			<p {...stylex.attrs(s.below)}>Content below stays put.</p>
		</div>
	)
}
