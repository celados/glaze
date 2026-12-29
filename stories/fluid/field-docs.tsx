import { createSignal } from 'solid-js'

import {
	Field,
	FieldControl,
	FieldError,
	FieldGroup,
	FieldLabel,
} from '../../src/components/field'
import { IconMail, IconSearch } from '../../src/components/icons'
import {
	fieldDocs,
	fieldDocsError,
	fieldDocsMultiple,
	fieldDocsPlaygroundDefaults,
	fieldDocsPlaygroundIcons,
	type FieldDocsArgs,
} from '../../verification/fluid/docs-data/field'
import { DemoColumn } from '../previews/demo-column'

// The sections of the FF InputGroup docs page (app/docs/input-group/page.tsx),
// composed from UI SDK's Field parts: a label, the control and its error.

/** "Basic": one Search field with a leading icon. */
export function FieldDocsBasic() {
	const [search, setSearch] = createSignal('')
	return (
		<DemoColumn>
			<FieldGroup>
				<Field>
					<FieldLabel>{fieldDocs.label}</FieldLabel>
					<FieldControl
						icon={IconSearch}
						placeholder={fieldDocs.placeholder}
						value={search()}
						onInput={(event) => setSearch(event.currentTarget.value)}
					/>
				</Field>
			</FieldGroup>
		</DemoColumn>
	)
}

/** "Multiple Fields": two fields in one group. */
export function FieldDocsMultiple() {
	return (
		<DemoColumn>
			<FieldGroup>
				<Field>
					<FieldLabel>{fieldDocsMultiple.name.label}</FieldLabel>
					<FieldControl placeholder={fieldDocsMultiple.name.placeholder} />
				</Field>
				<Field>
					<FieldLabel>{fieldDocsMultiple.email.label}</FieldLabel>
					<FieldControl
						type="email"
						icon={IconMail}
						placeholder={fieldDocsMultiple.email.placeholder}
					/>
				</Field>
			</FieldGroup>
		</DemoColumn>
	)
}

/** "Error State": an invalid value with its message, set by the app. */
export function FieldDocsError() {
	return (
		<DemoColumn>
			<FieldGroup>
				<Field invalid>
					<FieldLabel>{fieldDocsError.label}</FieldLabel>
					<FieldControl
						type="email"
						icon={IconMail}
						placeholder={fieldDocsError.placeholder}
						defaultValue={fieldDocsError.value}
					/>
					<FieldError match>{fieldDocsError.error}</FieldError>
				</Field>
			</FieldGroup>
		</DemoColumn>
	)
}

/** The Playground: one field configured by the story's args. */
export const fieldPlaygroundArgs: FieldDocsArgs = {
	...fieldDocsPlaygroundDefaults,
}
export const fieldPlaygroundArgTypes = {
	icon: { control: 'select', options: fieldDocsPlaygroundIcons },
} as const

const playgroundIcons = { search: IconSearch, mail: IconMail } as const

export function FieldPlayground(props: FieldDocsArgs) {
	return (
		<DemoColumn>
			<FieldGroup>
				<Field invalid={props.error || undefined} disabled={props.disabled}>
					<FieldLabel>{props.label}</FieldLabel>
					<FieldControl
						placeholder={props.placeholder}
						icon={
							props.icon === 'none' ? undefined : playgroundIcons[props.icon]
						}
					/>
					<FieldError match={props.error}>{fieldDocsError.error}</FieldError>
				</Field>
			</FieldGroup>
		</DemoColumn>
	)
}
