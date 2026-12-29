import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import path from 'node:path'
import { test } from 'node:test'

import { transform } from './codemod-beta24.mjs'

const fixtures = path.join(import.meta.dirname, 'fixtures/codemod-beta24')
const read = (name) => readFileSync(path.join(fixtures, name), 'utf8')

test('button: the fixture rewrites to the expected source and notes', () => {
	const result = transform(read('button.input.tsx.fixture'), 'button.tsx')
	assert.equal(result.code, read('button.expected.tsx.fixture'))
	assert.equal(`${result.notes.join('\n')}\n`, read('button.notes.txt'))
	// A second run changes nothing.
	assert.equal(transform(result.code, 'button.tsx').code, result.code)
})

test('row is dropped from a call with more arguments, and alone', () => {
	const source = `import { button, buttonStyle } from '@celados/glaze/stylex/button'
button({ row: true }, s.x)
button({ row: true })
buttonStyle({ variant: 'ghost', row: true }).root()
`
	assert.equal(
		transform(source, 'row.tsx').code,
		`import { button, buttonStyle } from '@celados/glaze/stylex/button'
button({}, s.x)
button()
buttonStyle({ variant: 'ghost' }).root()
`,
	)
})

test('an aliased rename keeps its local name', () => {
	const source = `import type { ButtonOptions as Look } from '@celados/glaze/stylex/button'
type L = Look
`
	assert.equal(
		transform(source, 'alias.tsx').code,
		`import type { ButtonStyleOptions as Look } from '@celados/glaze/stylex/button'
type L = Look
`,
	)
})

test('themes on colors / brand and unmapped brand roles are reported, not rewritten', () => {
	const source = `import { brand, colors } from '@celados/glaze/tokens.stylex'
import { brandRoles } from '@celados/glaze/tokens/brand-roles.stylex'
import { pageRoles } from '@celados/glaze/tokens/page-roles.stylex'
import { themes } from '@celados/glaze/tokens/themes.stylex'
import * as stylex from '@stylexjs/stylex'
const page = stylex.createTheme(colors, { background: '#fff' })
const recolor = stylex.createTheme(brand, { primary: 'red' })
const bare = [page, brandRoles]
const mapped = [page, brandRoles, ...pageRoles]
const stock = [...themes.system, brandRoles]
`
	const result = transform(source, 'theme.ts')
	assert.equal(result.code, source)
	assert.deepEqual(
		result.notes.map(
			(n) => n.split(':')[0] + ':' + n.split(':')[1].split(' ')[1],
		),
		['6:createTheme(colors,', '7:createTheme(brand,', '8:brandRoles'],
	)
})

test('a non-dismissible dialog and a command dialog are reported', () => {
	const source = `import { Command } from '@celados/glaze/command'
import { Dialog, DialogContent } from '@celados/glaze/dialog'
export const A = () => (
	<Dialog open dismissible={false}>
		<DialogContent>Saved?</DialogContent>
	</Dialog>
)
export const B = () => (
	<Dialog open>
		<DialogContent>
			<Command />
		</DialogContent>
	</Dialog>
)
export const C = () => (
	<Dialog open>
		<DialogContent closeButton={false}>
			<Command />
		</DialogContent>
	</Dialog>
)
`
	const result = transform(source, 'dialog.tsx')
	assert.equal(result.code, source)
	assert.deepEqual(
		result.notes.map((n) => n.split(':')[0]),
		['4', '10'],
	)
})
