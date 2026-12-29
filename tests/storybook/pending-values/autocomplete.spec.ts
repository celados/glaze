import { pendingInput, value } from '../pending-values'

// This component's pending controlled inputs (stories/previews/pending-values/autocomplete.tsx);
// the procedure is tests/storybook/pending-values.ts.
pendingInput({
	name: 'autocomplete',
	field: (s) => s.getByRole('combobox', { name: 'Pick autocomplete' }),
	focus: (s) => s.getByRole('combobox', { name: 'Pick autocomplete' }),
	resolved: (s) =>
		value(s.getByRole('combobox', { name: 'Pick autocomplete' }), 'Beta'),
	next: (s) =>
		value(s.getByRole('combobox', { name: 'Pick autocomplete' }), 'Alpha'),
})
