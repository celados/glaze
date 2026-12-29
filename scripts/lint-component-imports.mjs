// No private glue (docs/ui-sdk-migration/utilisation-layer.md): a styled
// component (`src/components/<name>.tsx`) is built from the public layers an
// app has, so an app can build the same component itself. Inside the library it
// imports only
//
// - `../primitives/*` (`@celados/glaze/primitives/*`),
// - `../stylex/*` (`@celados/glaze/stylex/*`),
// - `../motion/*` (`@celados/glaze/motion/*` and the motion helpers; never internal `../motion/chart/*`),
// - the `src/charts` entries the package exports (`../charts/kit`, `../charts/<family>`),
// - the `src/styles` files the package exports (tokens, `touch`, the catalog),
// - other components (`./<name>`),
//
// never `./internal/*`, internal `../charts/*` or `../motion/chart/*` modules, a raw `../styles/*.stylex` style object or any other
// unexported module. Package imports are not this lint's business
// (scripts/lint-sdk-boundary.mjs keeps UI SDK behind the primitives).
//
// `pending` lists the components not yet rebuilt on the public layers. It only
// shrinks: an entry that no longer breaks the rule, or names a missing file,
// fails the lint until it is removed.
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import path from 'node:path'

import { importsOf, isMain } from './source-ast.mjs'

export const pending = []

const layers = /^src\/(primitives|stylex|motion\/(?!chart\/))\//

/** The `src/` files the package exports, as repo paths without extension. */
function exportedSources(root) {
	const { exports } = JSON.parse(
		readFileSync(path.join(root, 'package.json'), 'utf8'),
	)
	return new Set(
		Object.values(exports)
			.filter((target) => typeof target === 'string' && !target.includes('*'))
			.map((target) => target.replace(/^\.\//, '').replace(/\.[^./]+$/, '')),
	)
}

/** Why `file` may not import `specifier`, or null when it may. */
export function verdict(file, specifier, exported) {
	if (!specifier.startsWith('.')) return null
	const target = path.posix
		.normalize(path.posix.join(path.posix.dirname(file), specifier))
		.replace(/\.(tsx?|m?js)$/, '')
	if (layers.test(target)) return null
	if (/^src\/components\/[^/]+$/.test(target)) return null
	if (exported.has(target) || exported.has(`${target}/index`)) return null
	if (target.startsWith('src/components/internal/'))
		return 'private glue: move it to the public layer it belongs to'
	if (target.startsWith('src/charts/'))
		return 'internal chart kit module: import from `../charts/kit` or `../charts/<family>`'
	if (target.startsWith('src/motion/chart/'))
		return 'internal chart motion module: import from `../charts/kit` or `../charts/<family>`'
	if (/^src\/styles\/.*\.stylex$/.test(target))
		return "a raw style object: use the component's `stylex/<name>` module"
	return 'not a public layer (primitives, stylex, motion, exported charts, tokens, components)'
}

/** Every violation under `root`, as `file:line: message`. */
export function check(root = process.cwd()) {
	const exported = exportedSources(root)
	const directory = path.join(root, 'src/components')
	const files = readdirSync(directory)
		.filter((name) => name.endsWith('.tsx'))
		.map((name) => `src/components/${name}`)
		.sort()
	const violations = []
	const breaking = new Set()
	for (const file of files)
		for (const { specifier, line } of importsOf(root, file)) {
			const reason = verdict(file, specifier, exported)
			if (!reason) continue
			breaking.add(file)
			if (!pending.includes(file))
				violations.push(`${file}:${line}: imports ${specifier}; ${reason}`)
		}
	// A style prop is typed `StyleArg` (`stylex/compose`), never StyleX's
	// `StyleXStyles`, which rejects a compiled style whose pseudo-element nests a
	// condition, such as `touch.target` (#324).
	for (const file of files)
		readFileSync(path.join(root, file), 'utf8')
			.split('\n')
			.forEach((text, index) => {
				if (/^\s*\w*[sS]tyles\??:\s*(stylex\.)?StyleXStyles\b/.test(text))
					violations.push(
						`${file}:${index + 1}: a style prop typed StyleXStyles; type it StyleArg from ../stylex/compose`,
					)
			})
	for (const file of pending) {
		if (!existsSync(path.join(root, file)))
			violations.push(`${file}: listed as pending but missing; remove it`)
		else if (!breaking.has(file))
			violations.push(
				`${file}: built on the public layers now; remove it from pending in scripts/lint-component-imports.mjs`,
			)
	}
	return violations
}

if (isMain(import.meta.url)) {
	const violations = check()
	if (violations.length) {
		console.error(violations.join('\n'))
		process.exitCode = 1
	} else
		console.log(
			`Component imports: public layers only (${pending.length} pending)`,
		)
}
