import assert from 'node:assert/strict'
import { mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { test } from 'node:test'

import { assertStylexVars } from './assert-stylex-vars.mjs'

test('a missing StyleX hash fails even when another token group is defined', () => {
	const directory = mkdtempSync(path.join(tmpdir(), 'glaze-vars-'))
	const css = path.join(directory, 'app.css')
	writeFileSync(
		css,
		':root{--x123abcd:red}.button{color:var(--x123abcd);background:var(--x987wxyz)}',
	)
	assert.throws(() => assertStylexVars(directory), /--x987wxyz/)
	writeFileSync(
		css,
		':root{--x123abcd:red;--x987wxyz:blue}.button{color:var(--x123abcd);background:var(--x987wxyz);gap:var(--x-gap)}',
	)
	assert.deepEqual(assertStylexVars(directory), {
		references: 2,
		definitions: 2,
	})
})
