// Scenario data of the Glaze-only form cases: the
// standalone Checkbox. No FF counterpart. Keep it framework-free.

export const formsCases = ['fluid-checkbox'] as const
export type FormsCase = (typeof formsCases)[number]

export const checkboxRows = [
	{ name: 'email', label: 'Email updates', checked: true, disabled: false },
	{ name: 'sms', label: 'Text messages', checked: false, disabled: false },
	{ name: 'calls', label: 'Phone calls', checked: false, disabled: true },
] as const
