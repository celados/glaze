import type { Plugin } from 'vite-plus'

import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs'
import path from 'node:path'

const QUERY = '?pattern'

/** Every module specifier a source file imports or re-exports. */
const specifiers = (source: string) =>
	[
		...source.matchAll(
			/(?:import|export)\s[^'"]*?from\s*['"]([^'"]+)['"]|import\s*\(\s*['"]([^'"]+)['"]\s*\)|import\s+['"]([^'"]+)['"]/g,
		),
	].map((m) => (m[1] ?? m[2] ?? m[3])!)

/** Packages every Glaze app already has: not worth listing per pattern. */
const BASELINE = new Set(['solid-js', '@solidjs/web', '@stylexjs/stylex'])

const packageOf = (specifier: string) =>
	specifier
		.split('/')
		.slice(0, specifier.startsWith('@') ? 2 : 1)
		.join('/')

function resolveFile(from: string, specifier: string): string {
	const base = path.resolve(path.dirname(from), specifier)
	for (const candidate of [
		base,
		`${base}.ts`,
		`${base}.tsx`,
		`${base}/index.ts`,
		`${base}/index.tsx`,
	])
		if (existsSync(candidate) && statSync(candidate).isFile()) return candidate
	throw new Error(`${from}: cannot resolve ${specifier}`)
}

/** The pattern folder a file belongs to: `blocks/dock`, `agents`, `shared`. */
function unitOf(relative: string) {
	const [kind, name] = relative.split('/')
	return kind === 'agents' || kind === 'shared' ? kind! : `${kind}/${name}`
}

/**
 * The files an app copies to use the pattern whose entry is `entry`: the entry,
 * every file it reaches through relative imports (other patterns, `shared/`
 * helpers, vendored engines), and each license or notice beside a vendored
 * file. Paths are relative to `patterns/`, which is the tree the app keeps.
 */
function walkPattern(root: string, entry: string) {
	const seen = new Set<string>()
	const modules = new Set<string>()
	const packages = new Set<string>()
	const visit = (file: string) => {
		if (seen.has(file)) return
		seen.add(file)
		for (const specifier of specifiers(readFileSync(file, 'utf8'))) {
			if (specifier.startsWith('.')) visit(resolveFile(file, specifier))
			else if (specifier.startsWith('@celados/glaze/')) modules.add(specifier)
			else if (!BASELINE.has(packageOf(specifier)))
				packages.add(packageOf(specifier))
		}
		// A license or notice travels with the vendored code it covers; a README with its folder.
		for (
			let dir = path.dirname(file);
			dir.startsWith(root) && dir !== root;
			dir = path.dirname(dir)
		)
			for (const name of readdirSync(dir))
				if (/^(LICENSE|NOTICE|README\.md$)/.test(name))
					seen.add(path.join(dir, name))
	}
	visit(entry)
	const own = unitOf(path.relative(root, entry))
	const rank = (relative: string) =>
		unitOf(relative) === own ? 0 : relative.startsWith('shared/') ? 2 : 1
	// The entry leads: a folder's index.tsx, or the agent kit file itself.
	const lead = path.relative(root, entry)
	const first = (relative: string) =>
		Number(relative !== lead && !relative.endsWith('/index.tsx'))
	const files = [...seen]
		.map((file) => path.relative(root, file))
		.sort(
			(a, b) => rank(a) - rank(b) || first(a) - first(b) || a.localeCompare(b),
		)
	return {
		files,
		modules: [...modules].sort(),
		packages: [...packages].sort(),
	}
}

/**
 * `import source from '~/patterns/blocks/dock?pattern'`: what an app copies to
 * use that pattern (`PatternSource`), walked at build time. Each file's code
 * is its own `?code` chunk, highlighted at build time and loaded only when the
 * page shows it: a pattern can reach thousands of lines.
 */
export function patternSource(patterns: string): Plugin {
	const root = path.resolve(patterns)
	return {
		name: 'glaze-site:pattern-source',
		enforce: 'pre',
		async resolveId(id, importer) {
			if (!id.endsWith(QUERY)) return null
			const resolved = await this.resolve(
				id.slice(0, -QUERY.length),
				importer,
				{ skipSelf: true },
			)
			return resolved && `\0${resolved.id}${QUERY}`
		},
		load(id) {
			if (!id.startsWith('\0') || !id.endsWith(QUERY)) return null
			const walked = walkPattern(root, id.slice(1, -QUERY.length))
			const files = walked.files.map((relative) => {
				const file = path.join(root, relative)
				this.addWatchFile(file)
				const lines = readFileSync(file, 'utf8').trim().split('\n').length
				return `{ path: ${JSON.stringify(relative)}, lines: ${lines}, load: () => import(${JSON.stringify(`${file}?code`)}) }`
			})
			return `export default { files: [${files.join(',\n')}], modules: ${JSON.stringify(walked.modules)}, packages: ${JSON.stringify(walked.packages)} }`
		},
	}
}
