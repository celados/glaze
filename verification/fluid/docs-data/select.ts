// Content of the FF Select docs page (upstream app/docs/select/page.tsx), one
// export per DocSection. Shared by the Glaze story (stories/fluid/select.stories.tsx)
// and the reference cases (reference/docs/select.tsx, copied into the app as
// docs-data/select.ts; the page writes the rows inline, the cases copy that JSX).
// Framework-free.

/** "Basic". */
export const selectDocsBasic = {
	placeholder: 'Select a fruit…',
	items: [
		{ value: 'apple', label: 'Apple' },
		{ value: 'banana', label: 'Banana' },
		{ value: 'cherry', label: 'Cherry' },
		{ value: 'mango', label: 'Mango' },
	],
} as const

/** "Variants": a bordered and a borderless trigger over three fruits. */
export const selectDocsVariants = {
	items: [
		{ value: 'apple', label: 'Apple' },
		{ value: 'banana', label: 'Banana' },
		{ value: 'cherry', label: 'Cherry' },
	],
	bordered: 'Bordered',
	borderless: 'Borderless',
} as const

/** "With Icons": the trigger shows the chosen theme's icon. */
export const selectDocsIcons = {
	placeholder: 'Theme',
	initial: 'system',
	items: [
		{ value: 'system', label: 'System', icon: 'monitor' },
		{ value: 'light', label: 'Light', icon: 'sun' },
		{ value: 'dark', label: 'Dark', icon: 'moon' },
	],
} as const

/** "Groups": two labelled groups split by a separator. */
export const selectDocsGroups = {
	placeholder: 'Settings…',
	groups: [
		{
			label: 'Account',
			items: [
				{ value: 'profile', label: 'Profile', icon: 'user' },
				{ value: 'email', label: 'Email', icon: 'mail' },
			],
		},
		{
			label: 'Preferences',
			items: [
				{ value: 'notifications', label: 'Notifications', icon: 'bell' },
				{ value: 'privacy', label: 'Privacy', icon: 'shield' },
			],
		},
	],
} as const

/** "Scrollable List": sixteen timezones. */
export const selectDocsTimezones = {
	placeholder: 'Select timezone…',
	items: [
		{ value: 'utc-8', label: '(UTC-8) Pacific Time' },
		{ value: 'utc-7', label: '(UTC-7) Mountain Time' },
		{ value: 'utc-6', label: '(UTC-6) Central Time' },
		{ value: 'utc-5', label: '(UTC-5) Eastern Time' },
		{ value: 'utc-4', label: '(UTC-4) Atlantic Time' },
		{ value: 'utc-3', label: '(UTC-3) Buenos Aires' },
		{ value: 'utc-1', label: '(UTC-1) Azores' },
		{ value: 'utc+0', label: '(UTC+0) London' },
		{ value: 'utc+1', label: '(UTC+1) Paris' },
		{ value: 'utc+2', label: '(UTC+2) Helsinki' },
		{ value: 'utc+3', label: '(UTC+3) Moscow' },
		{ value: 'utc+5:30', label: '(UTC+5:30) Mumbai' },
		{ value: 'utc+8', label: '(UTC+8) Singapore' },
		{ value: 'utc+9', label: '(UTC+9) Tokyo' },
		{ value: 'utc+10', label: '(UTC+10) Sydney' },
		{ value: 'utc+12', label: '(UTC+12) Auckland' },
	],
} as const

/** "Error State". */
export const selectDocsError = {
	placeholder: 'Select a role…',
	error: 'Please select a role to continue.',
	items: [
		{ value: 'admin', label: 'Admin' },
		{ value: 'editor', label: 'Editor' },
		{ value: 'viewer', label: 'Viewer' },
	],
} as const

/** "Disabled": a disabled select, and a select with one disabled item. */
export const selectDocsDisabled = {
	disabledPlaceholder: 'Disabled',
	partialPlaceholder: 'Some disabled…',
	items: [
		{ value: 'a', label: 'Available', disabled: false },
		{ value: 'b', label: 'Unavailable', disabled: true },
		{ value: 'c', label: 'Available', disabled: false },
	],
} as const
