// The UI SDK migration's per-component data (docs/ui-sdk-migration/plan.md
// §5.1, §5.2). Each rebuilt component owns one file per registry, named after
// its module in src/components, so two component PRs never edit the same file:
//   docs/ui-sdk-migration/map/<module>.json           the Rosetta entry
//       (validated against map.schema.json; read by the props gates)
//   docs/ui-sdk-migration/dom-contract/<module>.json  Glaze's side of the DOM
//       contract (validated against dom-contract.schema.json; read by
//       scripts/dom-contract.mjs)
// A directory is read in file-name order; a file's `$schema` key is dropped.
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import path from 'node:path'

export const mapDir = 'docs/ui-sdk-migration/map'
export const mapSchemaFile = 'docs/ui-sdk-migration/map.schema.json'
export const domContractDir = 'docs/ui-sdk-migration/dom-contract'
export const domContractSchemaFile =
	'docs/ui-sdk-migration/dom-contract.schema.json'

const component = /^[a-z][a-z0-9-]*\.json$/

/**
 * Every `<name>.json` of `dir` as `[name, file, entry]`, sorted by name. A file
 * whose name is not a module name is reported in `problems`.
 */
export function readEntries(root, dir) {
	const absolute = path.join(root, dir)
	const entries = []
	const problems = []
	if (!existsSync(absolute)) return { entries, problems }
	for (const name of readdirSync(absolute).sort()) {
		if (!name.endsWith('.json')) continue
		const file = `${dir}/${name}`
		if (!component.test(name)) {
			problems.push(
				`${file}: the file is named after a module in src/components (lowercase, hyphens)`,
			)
			continue
		}
		let data
		try {
			data = JSON.parse(readFileSync(path.join(absolute, name), 'utf8'))
		} catch (error) {
			problems.push(`${file}: ${error.message}`)
			continue
		}
		entries.push([name.slice(0, -'.json'.length), file, data])
	}
	return { entries, problems }
}

/** `{ name: entry }` for a directory, without each file's `$schema`. */
export function readComponents(root, dir) {
	const { entries } = readEntries(root, dir)
	return Object.fromEntries(
		entries.map(([name, , { $schema, ...entry }]) => [name, entry]),
	)
}
