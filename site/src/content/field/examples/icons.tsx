import {
	Field,
	FieldControl,
	FieldGroup,
	FieldLabel,
} from '@celados/glaze/field'
import { IconMail, IconSearch, IconUser } from '@celados/glaze/icons'
import * as stylex from '@stylexjs/stylex'

const s = stylex.create({ column: { width: 288, maxWidth: '100%' } })

export default function FieldIcons() {
	return (
		<div {...stylex.attrs(s.column)}>
			<FieldGroup>
				<Field>
					<FieldLabel>Search</FieldLabel>
					<FieldControl icon={IconSearch} placeholder="Search…" />
				</Field>
				<Field>
					<FieldLabel>Name</FieldLabel>
					<FieldControl icon={IconUser} placeholder="Your name" />
				</Field>
				<Field>
					<FieldLabel>Email</FieldLabel>
					<FieldControl
						type="email"
						icon={IconMail}
						placeholder="you@example.com"
					/>
				</Field>
			</FieldGroup>
		</div>
	)
}
