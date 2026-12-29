import {
	Field,
	FieldControl,
	FieldGroup,
	FieldLabel,
} from '@celados/glaze/field'
import { Separator } from '@celados/glaze/separator'
import { button } from '@celados/glaze/stylex/button'
import * as stylex from '@stylexjs/stylex'

const s = stylex.create({
	column: { width: 384, maxWidth: '100%' },
	full: { width: '100%' },
})

export default function FieldSeparator() {
	return (
		<div {...stylex.attrs(s.column)}>
			<FieldGroup>
				<Field name="sso-email">
					<FieldLabel>Work email</FieldLabel>
					<FieldControl type="email" placeholder="you@company.com" />
				</Field>
				<Separator label="Or continue with" />
				<button type="button" {...button({ variant: 'secondary' }, s.full)}>
					Continue with SSO
				</button>
			</FieldGroup>
		</div>
	)
}
