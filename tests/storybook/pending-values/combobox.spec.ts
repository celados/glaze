import { pendingInput, value } from '../pending-values'

// This component's pending controlled inputs (stories/previews/pending-values/combobox.tsx);
// the procedure is tests/storybook/pending-values.ts.
pendingInput({
	name: 'combobox',
	field: (s) => s.getByRole('combobox', { name: 'Pick combobox' }),
	focus: (s) => s.getByRole('combobox', { name: 'Pick combobox' }),
	resolved: (s) =>
		value(s.getByRole('combobox', { name: 'Pick combobox' }), 'Beta'),
	next: (s) =>
		value(s.getByRole('combobox', { name: 'Pick combobox' }), 'Alpha'),
})
