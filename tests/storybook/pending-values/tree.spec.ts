import { expect } from '@playwright/test'

import { pendingInput } from '../pending-values'

// This component's pending controlled inputs (stories/previews/pending-values/tree.tsx);
// the procedure is tests/storybook/pending-values.ts.
pendingInput({
	name: 'tree',
	field: (s) => s.getByRole('tree', { name: 'Pick tree' }),
	focus: (s) => s.getByRole('treeitem', { name: 'Beta' }),
	resolved: (s) =>
		expect(s.getByRole('treeitem', { selected: true })).toHaveAccessibleName(
			'Beta',
		),
	next: (s) =>
		expect(s.getByRole('treeitem', { selected: true })).toHaveAccessibleName(
			'Alpha',
		),
})
