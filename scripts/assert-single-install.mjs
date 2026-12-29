import assert from 'node:assert/strict'
import { existsSync, readdirSync, realpathSync } from 'node:fs'
import path from 'node:path'

/**
 * StyleX hashes variables from package name and path, not version, so two
 * installed copies of a Glaze package build cleanly but leave dangling
 * variables. Every physical copy reachable from the consumer must be one.
 */
export function assertSingleInstall(consumer, name = '@celados/glaze') {
	const physical = new Set()
	const top = path.join(consumer, 'node_modules', name)
	if (existsSync(top)) physical.add(realpathSync(top))
	// The isolated linker's store: node_modules/.bun/<name>@<version>/node_modules/<name>.
	const store = path.join(consumer, 'node_modules/.bun')
	if (existsSync(store))
		for (const entry of readdirSync(store)) {
			const candidate = path.join(store, entry, 'node_modules', name)
			if (existsSync(candidate)) physical.add(realpathSync(candidate))
		}
	assert(physical.size > 0, `${name} is not installed in ${consumer}`)
	assert.equal(
		physical.size,
		1,
		`${name} resolves to ${physical.size} physical paths: ${[...physical].join(', ')}`,
	)
	return [...physical][0]
}
