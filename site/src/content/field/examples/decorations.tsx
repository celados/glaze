import {
	Field,
	FieldControl,
	FieldGroup,
	FieldLabel,
} from '@celados/glaze/field'
import { IconEye, IconEyeOff, IconLock, IconSearch } from '@celados/glaze/icons'
import * as stylex from '@stylexjs/stylex'
import { createSignal } from 'solid-js'

const s = stylex.create({ column: { width: 288, maxWidth: '100%' } })

export default function FieldDecorations() {
	const [reveal, setReveal] = createSignal(false)
	return (
		<div {...stylex.attrs(s.column)}>
			<FieldGroup>
				<Field name="password">
					<FieldLabel
						action={{
							label: 'Forgot password?',
							render: (props) => <a href="#forgot" {...props} />,
						}}
					>
						Password
					</FieldLabel>
					<FieldControl
						type={reveal() ? 'text' : 'password'}
						icon={IconLock}
						defaultValue="difference-engine"
						action={{
							label: reveal() ? 'Hide password' : 'Show password',
							icon: reveal() ? IconEyeOff : IconEye,
							pressed: reveal(),
							onClick: () => setReveal((value) => !value),
						}}
					/>
				</Field>
				<Field name="slug">
					<FieldLabel>Workspace URL</FieldLabel>
					<FieldControl defaultValue="northwind" suffix=".northwind.app" />
				</Field>
				<Field name="search">
					<FieldLabel visuallyHidden>Search</FieldLabel>
					<FieldControl
						placeholder="Search the docs"
						trailingIcon={IconSearch}
					/>
				</Field>
			</FieldGroup>
		</div>
	)
}
