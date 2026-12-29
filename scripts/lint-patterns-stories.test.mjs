// The pattern-story gate (scripts/lint-patterns-stories.mjs) on fixture repos:
// a pattern counts as covered only when a story imports its code.
import assert from 'node:assert/strict'
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { after, test } from 'node:test'

import { check } from './lint-patterns-stories.mjs'

const roots = []
after(() => {
	for (const root of roots) rmSync(root, { recursive: true, force: true })
})

/** A fixture repo with `files` (path → content). */
function fixture(files) {
	const root = mkdtempSync(path.join(tmpdir(), 'glaze-patterns-stories-'))
	roots.push(root)
	for (const [file, content] of Object.entries(files)) {
		mkdirSync(path.dirname(path.join(root, file)), { recursive: true })
		writeFileSync(path.join(root, file), content)
	}
	return root
}

const pattern = {
	'patterns/blocks/example/index.tsx': 'export function Example() {}\n',
}

test('a story importing the pattern covers it', () => {
	const root = fixture({
		...pattern,
		'stories/example.stories.tsx':
			"import { Example } from '../patterns/blocks/example'\n",
	})
	assert.deepEqual(check(root).missing, [])
})

test('a pattern no story imports is reported', () => {
	const root = fixture({ ...pattern, 'stories/other.stories.tsx': '' })
	assert.deepEqual(check(root).missing, ['patterns/blocks/example'])
})

test('an import inside a comment covers nothing', () => {
	const root = fixture({
		...pattern,
		'stories/example.stories.tsx':
			"// import { Example } from '../patterns/blocks/example'\n/* import { Example } from '../patterns/blocks/example' */\n",
	})
	assert.deepEqual(check(root).missing, ['patterns/blocks/example'])
})

test('a type import covers a module of types alone, not one with code', () => {
	const root = fixture({
		...pattern,
		'patterns/agents/shapes.ts': 'export type Shape = { id: string }\n',
		'stories/example.stories.tsx':
			"import type { Example } from '../patterns/blocks/example'\nimport type { Shape } from '../patterns/agents/shapes'\n",
	})
	assert.deepEqual(check(root).missing, ['patterns/blocks/example'])
})

test('a site example a story shows carries its pattern', () => {
	const root = fixture({
		...pattern,
		'site/src/content/patterns/example/examples/basic.tsx':
			"import { Example } from '~/patterns/blocks/example'\n",
		'stories/example.stories.tsx':
			"import Basic from '../site/src/content/patterns/example/examples/basic'\n",
	})
	assert.deepEqual(check(root).missing, [])
})
