import {
	Field,
	FieldControl,
	FieldError,
	FieldGroup,
	FieldLabel,
} from '@celados/glaze/field'
import { button } from '@celados/glaze/stylex/button'
import * as stylex from '@stylexjs/stylex'

const s = stylex.create({
	form: {
		display: 'flex',
		flexDirection: 'column',
		gap: 16,
		width: 384,
		maxWidth: '100%',
	},
	row: { display: 'flex', gap: 8 },
})

export default function FieldValidation() {
	return (
		<form
			{...stylex.attrs(s.form)}
			onSubmit={(event) => event.preventDefault()}
		>
			<FieldGroup>
				<Field name="work-email">
					<FieldLabel>Work email address</FieldLabel>
					<FieldControl type="email" required defaultValue="ada" />
					<FieldError match="valueMissing">Enter your work email</FieldError>
					<FieldError match="typeMismatch">
						Enter a valid email address
					</FieldError>
				</Field>
				<Field name="website">
					<FieldLabel>Website</FieldLabel>
					<FieldControl type="url" required placeholder="https://example.com" />
					<FieldError />
				</Field>
			</FieldGroup>
			<div {...stylex.attrs(s.row)}>
				<button type="submit" {...button()}>
					Save
				</button>
				<button type="reset" {...button({ variant: 'secondary' })}>
					Reset
				</button>
			</div>
		</form>
	)
}
