// Every public styled component (`src/components/*.tsx` exported in
// package.json `exports`) must be exercised by a hydration fixture under
// `tests/ssr/hydration/components/*.tsx`, unless listed in `EXEMPT` with a
// reason. Past hydration bugs lived in styled components whose look was derived
// conditionally from props; a component added without a hydration case can
// drift silently between releases.
//
// Coverage requires a non-type import from a fixture in
// `tests/ssr/hydration/components/*.tsx` directly to `src/components/<name>`
// (relative or `@celados/glaze/<name>`). Transitive imports between components
// do not count, so each public module is intentionally rendered with its own
// conditional props.
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import path from 'node:path'

import { importsOf, isMain } from './source-ast.mjs'

/**
 * Exported `src/components/*.tsx` modules intentionally excluded from hydration
 * coverage, mapped to the reason each cannot or need not be rendered.
 * Entries must stay current: an unknown module or a covered one fails the gate.
 */
export const EXEMPT = {
	motion: 'Ref-callback helper (`motion()`), not a renderable component.',
	'projection-path':
		'Pure data helper (`buildProjectionPath()`), not a renderable component.',
}

const isSourceOnly = (file) => /^src\/components\/internal\//.test(file)

/** Resolve a package subpath against package.json `exports` (longest prefix). */
function exportedTarget(exportsMap, subpath) {
	if (subpath in exportsMap) return exportsMap[subpath]
	for (const pattern of Object.keys(exportsMap).sort(
		(a, b) => b.length - a.length,
	)) {
		if (!pattern.endsWith('*') || !subpath.startsWith(pattern.slice(0, -1)))
			continue
		const target = exportsMap[pattern]
		if (target === null) return null
		if (typeof target !== 'string') continue
		return target.replace('*', subpath.slice(pattern.length - 1))
	}
	return undefined
}

/** Public `src/components/*.tsx` module ids exported by package.json. */
export function exportedComponents(root) {
	const manifest = JSON.parse(
		readFileSync(path.join(root, 'package.json'), 'utf8'),
	)
	const exportsMap = manifest.exports ?? {}
	const directory = path.join(root, 'src/components')
	if (!existsSync(directory)) return []
	return readdirSync(directory)
		.filter((entry) => entry.endsWith('.tsx'))
		.map((entry) => `src/components/${entry}`)
		.filter((file) => !isSourceOnly(file))
		.map((file) => file.slice('src/components/'.length, -'.tsx'.length))
		.filter(
			(id) =>
				exportedTarget(exportsMap, `./${id}`) === `./src/components/${id}.tsx`,
		)
		.sort()
}

/** Resolve an import specifier from `file` to a `src/components/<id>` id, or null. */
function componentTarget(file, specifier, packageName) {
	if (specifier.startsWith('.')) {
		const target = path.posix
			.normalize(path.posix.join(path.posix.dirname(file), specifier))
			.replace(/\.(tsx?|m?js)$/, '')
		const match = /^src\/components\/([^/]+)$/.exec(target)
		return match ? match[1] : null
	}
	if (packageName && specifier.startsWith(`${packageName}/`)) {
		const subpath = specifier.slice(packageName.length + 1)
		if (!subpath.includes('/')) return subpath
	}
	return null
}

/** Check hydration coverage under `root`. Returns violations and summary counts. */
export function check(root = process.cwd(), exempt = EXEMPT) {
	const manifest = JSON.parse(
		readFileSync(path.join(root, 'package.json'), 'utf8'),
	)
	const packageName = typeof manifest.name === 'string' ? manifest.name : null
	const components = exportedComponents(root)
	const componentSet = new Set(components)

	const fixturesDir = path.join(root, 'tests/ssr/hydration/components')
	const fixtures = existsSync(fixturesDir)
		? readdirSync(fixturesDir)
				.filter((entry) => entry.endsWith('.tsx'))
				.map((entry) => `tests/ssr/hydration/components/${entry}`)
				.sort()
		: []

	const covered = new Set()
	for (const file of fixtures) {
		for (const imp of importsOf(root, file)) {
			if (imp.typeOnly) continue
			const id = componentTarget(file, imp.specifier, packageName)
			if (id && componentSet.has(id)) covered.add(id)
		}
	}

	const violations = []
	for (const [id, reason] of Object.entries(exempt)) {
		if (typeof reason !== 'string' || reason.trim().length === 0) {
			violations.push(
				`EXEMPT['${id}']: requires a non-empty reason in scripts/lint-hydration-coverage.mjs`,
			)
		}
		if (!componentSet.has(id)) {
			violations.push(
				`EXEMPT['${id}']: no exported src/components/${id}.tsx module; remove the stale exemption`,
			)
		} else if (covered.has(id)) {
			violations.push(
				`EXEMPT['${id}']: covered by a hydration fixture now; remove it from EXEMPT in scripts/lint-hydration-coverage.mjs`,
			)
		}
	}

	const missing = []
	for (const id of components) {
		if (!covered.has(id) && !(id in exempt)) {
			missing.push(id)
			violations.push(
				`src/components/${id}.tsx: missing hydration case under tests/ssr/hydration/components/ (render it with its conditional look props, or add an EXEMPT entry with a reason)`,
			)
		}
	}

	return {
		violations,
		missing,
		total: components.length,
		covered: covered.size,
		exempt: Object.keys(exempt).length,
		fixtures: fixtures.length,
	}
}

if (isMain(import.meta.url)) {
	const result = check()
	if (result.violations.length > 0) {
		console.error(result.violations.join('\n'))
		process.exitCode = 1
	} else {
		console.log(
			`Hydration coverage: ${result.covered}/${result.total} exported components covered across ${result.fixtures} fixtures (${result.exempt} exempt)`,
		)
	}
}
