// Every pattern has a story (docs/architecture.md#library-and-patterns). Storybook
// is where a pattern is browsed, reviewed and tested, so a pattern no story
// reaches is one nobody sees break: the AI Sidebar lost its story in 0b602f58
// and nothing noticed.
//
// A module is an entry of patterns/<kind>/ (a directory or a file; `shared/`
// holds helpers, not patterns). It is covered when a story reaches it: the
// relative imports of every `stories/**/*.stories.tsx`, followed through
// stories/, patterns/ and the site examples a story shows
// (site/src/content/patterns, which import their pattern as `~/patterns/…`).
// A pattern used only inside another pattern is covered by that one's story.
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const KINDS = ['agents', 'blocks', 'effects', 'screens']
const EXTENSIONS = ['.tsx', '.ts', '.mjs', '.js']

const walk = (directory) =>
	readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
		const file = path.join(directory, entry.name)
		return entry.isDirectory()
			? walk(file)
			: /\.(tsx?|m?js)$/.test(entry.name)
				? [file]
				: []
	})

const stripComments = (source) =>
	source.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '')

// The imports of a file, outside comments. `type` marks `import type` /
// `export type`: it reaches a module's types, never code a story renders.
const specifiers = (source) =>
	[
		...stripComments(source).matchAll(
			/(?:import|export)\s[^'"`]*?from\s*['"]([^'"]+)['"]|import\(\s*['"]([^'"]+)['"]\s*\)|^\s*import\s*['"]([^'"]+)['"]/gm,
		),
	].map((match) => ({
		specifier: match[1] ?? match[2] ?? match[3],
		type: /^(?:import|export)\s+type\s/.test(match[0]),
	}))

// A module of types alone (every export a type or an interface) renders
// nothing, so a type import is all the coverage it can have.
const typesOnly = (file) => {
	const exports = stripComments(readFileSync(file, 'utf8')).match(
		/^export\s+\S+/gm,
	)
	return (
		exports !== null &&
		exports.every((line) => /^export\s+(?:type|interface)$/.test(line))
	)
}

// A relative or `~/patterns/` specifier to the file it names (`./x` → x.tsx,
// x/index.tsx).
function resolve(root, from, specifier) {
	const bare = specifier.replace(/\?.*$/, '')
	const base = bare.startsWith('~/patterns/')
		? path.join(root, bare.slice(2))
		: bare.startsWith('.')
			? path.resolve(path.dirname(from), bare)
			: null
	if (!base) return null
	const candidates = [
		base,
		...EXTENSIONS.map((extension) => base + extension),
		...EXTENSIONS.map((extension) => path.join(base, `index${extension}`)),
	]
	return (
		candidates.find(
			(candidate) => existsSync(candidate) && statSync(candidate).isFile(),
		) ?? null
	)
}

/** The pattern modules under `root` that no story reaches, as repo paths. */
export function check(root) {
	const stories = walk(path.join(root, 'stories')).filter((file) =>
		file.endsWith('.stories.tsx'),
	)
	const reached = new Set()
	const typeReached = new Set()
	const queue = [...stories]
	while (queue.length > 0) {
		const file = queue.pop()
		if (reached.has(file)) continue
		reached.add(file)
		for (const { specifier, type } of specifiers(readFileSync(file, 'utf8'))) {
			const target = resolve(root, file, specifier)
			if (type) {
				if (target) typeReached.add(target)
				continue
			}
			if (
				target &&
				!reached.has(target) &&
				['stories', 'patterns', path.join('site', 'src', 'content', 'patterns')]
					.map((directory) => path.join(root, directory) + path.sep)
					.some((directory) => target.startsWith(directory))
			)
				queue.push(target)
		}
	}

	const missing = KINDS.flatMap((kind) => {
		const directory = path.join(root, 'patterns', kind)
		if (!existsSync(directory)) return []
		return readdirSync(directory)
			.map((entry) => path.join(directory, entry))
			.filter((module) =>
				statSync(module).isDirectory()
					? ![...reached].some((file) => file.startsWith(module + path.sep))
					: /\.(tsx?|m?js)$/.test(module) &&
						!reached.has(module) &&
						!(typeReached.has(module) && typesOnly(module)),
			)
			.map((module) => path.relative(root, module))
	})
	return { missing, stories: stories.length }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
	const { missing, stories } = check(process.cwd())
	if (missing.length > 0) {
		console.error(
			`lint-patterns-stories: ${missing.length} pattern module(s) no story reaches (add a stories/patterns/<kind>/<name>.stories.tsx, or delete the module if nothing uses it):\n${missing.map((module) => `  ${module}`).join('\n')}`,
		)
		process.exit(1)
	}
	console.log(
		`lint-patterns-stories: every pattern module is reached from ${stories} story files`,
	)
}
