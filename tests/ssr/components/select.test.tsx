import { renderToString } from '@solidjs/web'
import { expect, test } from 'vitest'

import {
	Select,
	SelectContent,
	SelectTrigger,
} from '../../../src/components/select'

// Select's own server-render cases (bun run test:ssr). Every module's plain
// server render is tests/ssr/solid.test.tsx; a component's specific cases live
// in tests/ssr/components/<module>.test.tsx.

// A settings-row Select call site (a Language row): `items` on the root, so the
// server HTML shows the chosen label, not its key
// (docs/ui-sdk-migration/components/select.md, "Server HTML").
test('a settings row server-renders the chosen label of its select', () => {
	const html = renderToString(() => (
		<Select
			items={[
				{ value: 'en-US', label: 'English (US)' },
				{ value: 'en-GB', label: 'English (UK)' },
				{ value: 'de', label: 'Deutsch' },
			]}
			defaultValue="en-GB"
		>
			<SelectTrigger aria-label="Language" />
			<SelectContent />
		</Select>
	))
	const value = html.match(/data-slot="select-value"[^>]*>([^<]*)</)?.[1]
	expect(value).toBe('English (UK)')
})
