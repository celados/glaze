import assert from 'node:assert/strict'
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { test } from 'node:test'

import { assertSingleInstall } from './assert-single-install.mjs'

const install = (consumer, ...segments) => {
	const dir = path.join(consumer, ...segments, '@celados/glaze')
	mkdirSync(dir, { recursive: true })
	writeFileSync(path.join(dir, 'package.json'), '{}')
}

test('a nested second Glaze copy fails, a single copy passes', () => {
	const consumer = mkdtempSync(path.join(tmpdir(), 'glaze-single-'))
	install(consumer, 'node_modules')
	assert.ok(assertSingleInstall(consumer))
	install(consumer, 'node_modules/.bun/ui@1.0.0/node_modules')
	assert.throws(() => assertSingleInstall(consumer), /2 physical paths/)
})
