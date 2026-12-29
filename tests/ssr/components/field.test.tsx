import { renderToString } from '@solidjs/web'
import {
	Field as RawField,
	FieldControl as RawControl,
	FieldError as RawError,
	FieldLabel as RawLabel,
} from '@ui-sdk/solid/field'
import { expect, test } from 'vitest'

import {
	Field,
	FieldControl,
	FieldDescription,
	FieldLabel,
} from '../../../src/components/field'

// Field's own server-render cases (bun run test:ssr); the hydration fixture
// (tests/ssr/hydration/components/field.tsx) checks the same HTML in a browser.

const ids = (html: string, attribute: string) =>
	html.match(new RegExp(`${attribute}="([^"]*)"`))?.[1]?.split(' ') ?? []

test('the server writes the label’s for, the control’s name and its description', () => {
	const html = renderToString(() => (
		<Field>
			<FieldLabel>Email</FieldLabel>
			<FieldControl type="email" />
			<FieldDescription>We only use it for receipts.</FieldDescription>
		</Field>
	))
	const control = html.match(/<input[^>]*>/)![0]
	const label = html.match(/<label[^>]*>/)![0]
	expect(ids(label, 'for')).toEqual(ids(control, 'id'))
	expect(ids(control, 'aria-labelledby')).toEqual(ids(label, 'id'))
	const description = html.match(
		/<p[^>]*data-slot="field-description"[^>]*>/,
	)![0]
	expect(ids(control, 'aria-describedby')).toEqual(ids(description, 'id'))
})

// Partly fixed upstream by 0.1.0-beta.7 (vercel-labs/ui#520,
// docs/ui-sdk-migration/upstream/field-server-error-id.issue.md): on raw UI
// SDK, the server's aria-describedby now names the error by the id it renders
// with, but still names `<field>-description` with no description in the
// field. The test records the remaining gap; it fails once upstream closes it.
test('raw UI SDK: on the server, aria-describedby names the error and a missing description', () => {
	const html = renderToString(() => (
		<RawField invalid>
			<RawLabel>Handle</RawLabel>
			<RawControl />
			<RawError match>That handle is taken.</RawError>
		</RawField>
	))
	const control = html.match(/<input[^>]*>/)![0]
	const error = html.match(/<div[^>]*data-slot="field-error"[^>]*>/)![0]
	const described = ids(control, 'aria-describedby')
	const missing = described.filter((id) => !html.includes(`id="${id}"`))
	expect(described).toContain(ids(error, 'id')[0])
	expect(missing).toHaveLength(1)
	expect(missing[0]).toMatch(/-description$/)
})
