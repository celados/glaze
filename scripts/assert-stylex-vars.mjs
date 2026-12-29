import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import path from 'node:path'

export function assertStylexVars(directory) {
	const css = readdirSync(directory, { recursive: true })
		.filter((file) => file.endsWith('.css'))
		.map((file) => readFileSync(path.join(directory, file), 'utf8'))
		.join('\n')
	assert(css, `No CSS in ${directory}`)
	// StyleX hashes defineVars names as --x plus an alphanumeric hash. Runtime
	// variables such as --x-gap are assigned by components and are not static vars.
	const references = new Set(
		[...css.matchAll(/var\(\s*(--x[a-z0-9]{7,})\b/g)].map((match) => match[1]),
	)
	const definitions = new Set(
		[...css.matchAll(/(--x[a-z0-9]{7,})\s*:/g)].map((match) => match[1]),
	)
	const dangling = [...references].filter((name) => !definitions.has(name))
	assert.deepEqual(dangling, [], `Dangling StyleX variables in ${directory}`)
	return { references: references.size, definitions: definitions.size }
}
