// The hydration coverage gate (scripts/lint-hydration-coverage.mjs) on fixture
// repos: every exported src/components/*.tsx module must be value-imported by a
// hydration fixture or explicitly exempt with a reason.
import assert from 'node:assert/strict'
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { after, test } from 'node:test'

import { check } from './lint-hydration-coverage.mjs'

const roots = []
after(() => {
	for (const root of roots) rmSync(root, { recursive: true, force: true })
})

function fixture(files) {
	const root = mkdtempSync(path.join(tmpdir(), 'glaze-hydration-coverage-'))
	roots.push(root)
	for (const [file, content] of Object.entries(files)) {
		mkdirSync(path.dirname(path.join(root, file)), { recursive: true })
		writeFileSync(path.join(root, file), content)
	}
	return root
}

const manifest = JSON.stringify({
	name: '@celados/glaze',
	exports: {
		'./*': './src/components/*.tsx',
	},
})

test('a fixture value-importing the component covers it', () => {
	const root = fixture({
		'package.json': manifest,
		'src/components/badge.tsx': 'export function Badge() { return null }\n',
		'tests/ssr/hydration/components/badge.tsx':
			"import { Badge } from '../../../../src/components/badge'\nexport const claim = 'span'\nexport function Fixture() { return <Badge /> }\n",
	})
	const result = check(root, {})
	assert.deepEqual(result.violations, [])
	assert.equal(result.covered, 1)
})

test('a package self-import from a fixture covers the component', () => {
	const root = fixture({
		'package.json': manifest,
		'src/components/badge.tsx': 'export function Badge() { return null }\n',
		'tests/ssr/hydration/components/badge.tsx':
			"import { Badge } from '@celados/glaze/badge'\nexport const claim = 'span'\nexport function Fixture() { return <Badge /> }\n",
	})
	assert.deepEqual(check(root, {}).violations, [])
})

test('a type-only import does not cover a component', () => {
	const root = fixture({
		'package.json': manifest,
		'src/components/badge.tsx':
			'export type BadgeProps = {}\nexport function Badge() { return null }\n',
		'tests/ssr/hydration/components/badge.tsx':
			"import type { BadgeProps } from '../../../../src/components/badge'\nexport const claim = 'span'\nexport function Fixture() { return null as unknown as BadgeProps }\n",
	})
	assert.deepEqual(check(root, {}).missing, ['badge'])
})

test('a missing component is reported unless explicitly exempt with a reason', () => {
	const root = fixture({
		'package.json': manifest,
		'src/components/badge.tsx': 'export function Badge() { return null }\n',
		'src/components/motion.tsx': 'export function motion() {}\n',
	})
	assert.deepEqual(check(root, {}).missing, ['badge', 'motion'])
	assert.deepEqual(
		check(root, {
			badge: 'Temporarily exempt',
			motion: 'Helper, not a component',
		}).violations,
		[],
	)
})

test('an empty exemption reason, stale exemption, or covered exemption fails', () => {
	const root = fixture({
		'package.json': manifest,
		'src/components/badge.tsx': 'export function Badge() { return null }\n',
		'src/components/motion.tsx': 'export function motion() {}\n',
		'tests/ssr/hydration/components/badge.tsx':
			"import { Badge } from '../../../../src/components/badge'\nexport const claim = 'span'\nexport function Fixture() { return <Badge /> }\n",
	})
	const result = check(root, {
		badge: 'covered now',
		motion: '   ',
		ghost: 'deleted module',
	})
	assert.equal(result.violations.length, 3)
	assert.ok(result.violations.some((v) => v.includes("EXEMPT['badge']")))
	assert.ok(result.violations.some((v) => v.includes("EXEMPT['motion']")))
	assert.ok(result.violations.some((v) => v.includes("EXEMPT['ghost']")))
})
