// Copy of the FF InputGroup docs page (upstream app/docs/input-group/page.tsx),
// one export per DocSection: "Basic" is one Search field with a leading icon.
// Used by stories/fluid/field.stories.tsx.
export const fieldDocs = {
	label: 'Search',
	placeholder: 'Search teamspaces...',
} as const

/** "Multiple Fields": a Name and an Email field in one group. */
export const fieldDocsMultiple = {
	name: { label: 'Name', placeholder: 'Your name' },
	email: { label: 'Email', placeholder: 'you@example.com' },
} as const

/** "Error State": an Email field that starts with an invalid value. */
export const fieldDocsError = {
	label: 'Email',
	placeholder: 'you@example.com',
	value: 'bad@',
	error: 'Please enter a valid email address.',
} as const

/**
 * The Playground (FF's page has no configurable playground; its InputField
 * props table is the configuration): the default state, also the Storybook args
 * of the Glaze story and the defaults the reference parses its `mode` against
 * (docs-data/args.ts). `error` shows `fieldDocsError.error`.
 */
export const fieldDocsPlaygroundDefaults = {
	label: 'Email',
	placeholder: 'you@example.com',
	icon: 'mail',
	error: false,
	disabled: false,
} as const satisfies Record<string, string | boolean>

export const fieldDocsPlaygroundIcons = ['none', 'search', 'mail'] as const

export type FieldDocsArgs = {
	label: string
	placeholder: string
	icon: (typeof fieldDocsPlaygroundIcons)[number]
	error: boolean
	disabled: boolean
}
