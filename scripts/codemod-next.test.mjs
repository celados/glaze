import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import path from 'node:path'
import { test } from 'node:test'

import { loadRules, transform } from './codemod-next.mjs'

const fixtures = path.join(import.meta.dirname, 'fixtures/codemod-next')
const read = (name) => readFileSync(path.join(fixtures, name), 'utf8')
const rules = loadRules()

for (const name of ['styles', 'components', 'jsx'])
	test(`${name}: the fixture rewrites to the expected source and notes`, () => {
		const result = transform(
			read(`${name}.input.tsx.fixture`),
			`${name}.tsx`,
			rules,
		)
		assert.equal(result.code, read(`${name}.expected.tsx.fixture`))
		assert.equal(`${result.notes.join('\n')}\n`, read(`${name}.notes.txt`))
		// A second run changes nothing: the rewritten imports are the new surface.
		const again = transform(result.code, `${name}.tsx`, rules)
		assert.equal(again.code, result.code)
	})

// Every import-path row of the table is either applied or reported: a row the
// codemod silently skips would leave an app on a path that no longer exists.
test('every import-path row is applied or reported', () => {
	const markdown = readFileSync(
		path.join(
			import.meta.dirname,
			'../docs/ui-sdk-migration/downstream-renames.md',
		),
		'utf8',
	)
	const rows = []
	let heading = ''
	for (const line of markdown.split('\n')) {
		if (line.startsWith('## ')) heading = line.slice(3)
		if (heading !== 'Module paths' && !heading.startsWith('Component modules'))
			continue
		const cells = line
			.split('|')
			.slice(1, -1)
			.map((cell) => cell.trim())
		if (cells.length !== 2 || !cells[0].startsWith('`@celados/glaze/')) continue
		rows.push(cells)
	}
	assert.ok(rows.length > 60, `read ${rows.length} rows`)
	const silent = []
	for (const [oldCell, newCell] of rows) {
		const [module, ...symbols] = [...oldCell.matchAll(/`([^`]+)`/g)].map(
			(m) => m[1],
		)
		const concrete = module.replace('<name>', 'example')
		const symbol =
			/^`[^`]+`\s*\(/.test(oldCell) || !symbols.length
				? 'Example'
				: (/^[\w$]+/.exec(symbols[0])?.[0] ?? 'Example')
		const source = `import { ${symbol} } from '${concrete}'\n`
		const result = transform(source, 'row.tsx', rules)
		const applied = result.code !== source
		if (!applied && !result.notes.length) silent.push(`${oldCell} | ${newCell}`)
		// A row whose replacement is one module moves the import there.
		const [target] = [...newCell.matchAll(/`([^`]+)`/g)].map((m) => m[1])
		if (
			newCell.startsWith('`@celados/glaze/') &&
			!symbols.length &&
			!/^`[^`]+`\s*\(/.test(oldCell)
		)
			assert.match(result.code, new RegExp(`from '${target}'`), oldCell)
	}
	assert.deepEqual(silent, [])
})

test('option keys named …Class become the new names, shorthand included', () => {
	const source = `import { attachFluidGroup } from '@celados/glaze/motion/group'
const highlightClass = 'x'
attachFluidGroup(root, { highlightClass, selectedClass: 'y', ringClass: 'z', other: 1 })
`
	const { code, notes } = transform(source, 'group.ts', rules)
	assert.match(
		code,
		/\{ highlight: highlightClass, selected: 'y', ring: 'z', other: 1 \}/,
	)
	assert.equal(notes.length, 1)
	assert.match(notes[0], /^3: options renamed/)
})

test('a module that is not public is reported, side-effect CSS imports are not', () => {
	const { code, notes } = transform(
		`import '@celados/glaze/reset.css'\nimport { Gone } from '@celados/glaze/no-such-module'\n`,
		'x.ts',
		rules,
	)
	assert.match(code, /no-such-module/)
	assert.deepEqual(notes, [
		'2: @celados/glaze/no-such-module is not a public module of this release (a typecheck can still pass when a 0.33 copy is hoisted in node_modules; the bundle fails): see docs/ui-sdk-migration/downstream-migration.md#the-type-checker-blind-spot',
	])
})

test('a value import of a name that is only a type now is reported (log row 6)', () => {
	const { notes } = transform(
		`import { DialogProps } from '@celados/glaze/dialog'\nexport const x = DialogProps\n`,
		'x.ts',
		rules,
	)
	assert.deepEqual(notes, [
		'1: DialogProps is only a type in @celados/glaze/dialog now: the value (a component or function) is gone',
	])
	// Used as a type only, it passes.
	assert.deepEqual(
		transform(
			`import { DialogProps } from '@celados/glaze/dialog'\nexport type X = DialogProps\n`,
			'x.ts',
			rules,
		).notes,
		[],
	)
})

test('Toaster: the component becomes ToastRegion, the type stays', () => {
	const { code, notes } = transform(
		`import { createToaster, Toaster } from '@celados/glaze/toast'\nexport let t: Toaster\nexport const R = () => <Toaster toaster={t} />\n`,
		'x.tsx',
		rules,
	)
	assert.match(
		code,
		/import \{ createToaster, type Toaster, ToastRegion \} from '@celados\/glaze\/toast'/,
	)
	assert.match(code, /<ToastRegion toaster=\{t\} \/>/)
	assert.deepEqual(notes, [])
})

test('wildcard subpaths with a suffix resolve; dynamic imports are checked', () => {
	const { notes } = transform(
		`import * as indigo from '@celados/glaze/tokens/brands/indigo.stylex'\nconst gone = () => import('@celados/glaze/headless/popover')\nconst none = () => import('@celados/glaze/no-such-module')\n`,
		'x.ts',
		rules,
	)
	assert.equal(notes.length, 2)
	assert.match(notes[0], /^2: @celados\/glaze\/headless\/popover: removed/)
	assert.match(
		notes[1],
		/^3: @celados\/glaze\/no-such-module is not a public module/,
	)
})

test('an Ark namespace member with no part is reported where it is used (log row 8)', () => {
	const { code, notes } = transform(
		`import { SegmentGroup } from '@celados/glaze/segment-group'\nexport const R = () => <SegmentGroup.Root><SegmentGroup.Label>L</SegmentGroup.Label></SegmentGroup.Root>\n`,
		'x.tsx',
		rules,
	)
	assert.match(code, /<SegmentedControl>/)
	assert.ok(
		notes.some((n) => /SegmentGroup\.Label: removed/.test(n)),
		notes.join('\n'),
	)
	// The namespace is never renamed into a member that does not exist.
	assert.doesNotMatch(code, /SegmentedControl\.Label/)
})

// Field's description and error: a value that is always text is shown plainly,
// and a `|| undefined` fallback adds nothing to the test (the app's lint
// rejects an always-true `&&` and `!!(x || undefined)`).
const field = (attrs) =>
	transform(
		`import { Field } from '@celados/glaze/field'\nexport const F = () => <Field label="Name" ${attrs} />\n`,
		'field.tsx',
		rules,
	).code

test('Field: a template-literal description is the plain element', () => {
	const code = field('description={`Up to ${max} characters`}')
	assert.match(
		code,
		/<FieldDescription>\{`Up to \$\{max\} characters`\}<\/FieldDescription>/,
	)
	assert.doesNotMatch(code, /`\s*&&/)
})

test('Field: a string description in braces is the plain element', () => {
	const code = field(`description={'Shown to others'}`)
	assert.match(
		code,
		/<FieldDescription>\{'Shown to others'\}<\/FieldDescription>/,
	)
	assert.doesNotMatch(code, /&&/)
})

test('Field: a dynamic description stays conditional, without the fallback', () => {
	const code = field('description={hint() || undefined}')
	assert.match(
		code,
		/\{hint\(\) && <FieldDescription>\{hint\(\) \|\| undefined\}<\/FieldDescription>\}/,
	)
})

test('Field: an error with a `|| undefined` fallback tests the value itself', () => {
	const code = field('error={errors().name || undefined}')
	assert.match(code, /invalid=\{!!errors\(\)\.name\}/)
	assert.match(code, /<FieldError match=\{!!errors\(\)\.name\}>/)
	assert.doesNotMatch(code, /\|\| undefined\)/)
})

test('Field: a template-literal error is always shown', () => {
	const code = field('error={`Taken: ${name}`}')
	assert.match(code, /invalid=\{true\}/)
	assert.match(code, /<FieldError match=\{true\}>/)
})
