// `bun run skill:generate` writes skills/glaze/references/catalog.md, the Glaze
// skill's component catalog: every public module, one line each, with the file
// and type that hold its props. `--check` fails when the catalog is stale, when a
// public module has no discovery group, when a reference file is neither
// generated nor hand-written below, or when a relative link in the skill leaves
// skills/glaze (the installed skill is that directory alone).
//
// Sources: package.json exports (import paths), scripts/discovery-groups.json
// (groups and the one-line purpose of each module: selection prose, human-owned),
// scripts/discovery-primitives.json (the same for Glaze's own primitives),
// and the module sources (exported `*Props` / `*Options` types, followed through
// `export … from` re-exports).
import assert from 'node:assert/strict'
import { existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'
import path from 'node:path'

const root = path.resolve(import.meta.dirname, '..')
const read = (file) => readFileSync(path.join(root, file), 'utf8')
const manifest = JSON.parse(read('package.json'))
const groups = JSON.parse(read('scripts/discovery-groups.json'))
// The one-line purpose of each of Glaze's own primitives (src/primitives/).
const primitivePurposes = JSON.parse(read('scripts/discovery-primitives.json'))
const skill = 'skills/glaze'
const directory = `${skill}/references`
const handWritten = [
	'drag-and-drop.md',
	'flutter.md',
	'selection.md',
	'system.md',
	'ui-sdk.md',
]
const check = process.argv.includes('--check')
const repoUrl = 'https://github.com/celados/glaze/blob/main'
const filesIn = (directory) =>
	readdirSync(path.join(root, directory), { recursive: true })
		.filter((file) => /\.tsx?$/.test(file) && !file.endsWith('.d.ts'))
		.map((file) => `${directory}/${file}`)
		.sort()
const exportedTarget = (subpath) => {
	if (manifest.exports[subpath]) return manifest.exports[subpath]
	for (const pattern of Object.keys(manifest.exports).sort(
		(a, b) => b.length - a.length,
	)) {
		if (!pattern.endsWith('*') || !subpath.startsWith(pattern.slice(0, -1)))
			continue
		if (manifest.exports[pattern] === null) return null
		return manifest.exports[pattern].replace(
			'*',
			subpath.slice(pattern.length - 1),
		)
	}
}
const assertExported = (id, file) => {
	const subpath = `./${id}`
	assert.equal(
		exportedTarget(subpath),
		`./${file}`,
		`Missing or incorrect package export: ${subpath}`,
	)
}
// internal modules are implementation detail, not package exports.
const isSourceOnly = (file) => /^src\/components\/internal\//.test(file)
const moduleId = (file, base) =>
	file
		.slice(base.length)
		.replace(/\.tsx?$/, '')
		.replace(/\/index$/, '')
// The components, each component's style functions (`stylex/<name>`), the
// motion an app needs (`motion/<name>`, listed by name in package.json) and
// `tokens/regions`, the one token module an app calls as a function.
const solidModules = new Map([
	...filesIn('src/components')
		.filter((file) => file.endsWith('.tsx') && !isSourceOnly(file))
		.map((file) => [moduleId(file, 'src/components/'), file]),
	...filesIn('src/stylex').map((file) => [
		`stylex/${moduleId(file, 'src/stylex/')}`,
		file,
	]),
	...Object.entries(manifest.exports)
		.filter(
			([subpath]) =>
				/^\.\/(motion|charts)\/[^*]+$/.test(subpath) ||
				subpath === './tokens/regions',
		)
		.map(([subpath, target]) => [subpath.slice(2), target.slice(2)]),
])
for (const [id, file] of solidModules) assertExported(id, file)
const selections = groups.flatMap((group) => Object.keys(group.modules))
assert.equal(
	new Set(selections).size,
	selections.length,
	'Each module needs one discovery group',
)
assert.deepEqual(
	[...selections].sort(),
	[...solidModules.keys()].sort(),
	'Update scripts/discovery-groups.json for public module additions/removals',
)
for (const group of groups)
	for (const [id, purpose] of Object.entries(group.modules))
		assert.ok(
			!purpose.includes('\n') && purpose.length <= 140,
			`discovery-groups.json: ${id} needs a one-line purpose (≤ 140 characters); options belong in its props type's JSDoc`,
		)

const resolveSource = (from, specifier) => {
	if (!specifier.startsWith('.')) return
	const base = path.posix.normalize(
		path.posix.join(path.posix.dirname(from), specifier),
	)
	return [`${base}.tsx`, `${base}.ts`, `${base}/index.tsx`, `${base}/index.ts`]
		.filter((file) => existsSync(path.join(root, file)))
		.at(0)
}
/** The modules a file re-exports whole (`export * from`). */
const starTargets = (file) =>
	[...read(file).matchAll(/^export \* from '([^']+)'/gm)]
		.map((match) => resolveSource(file, match[1]))
		.filter(Boolean)
const isPropsName = (name) => /(Props|Options)$/.test(name)
// Every exported `*Props` / `*Options` type of a module with the file that
// declares it: local declarations, then `export type { … } from` re-exports.
const propsTypes = (file) => {
	const source = read(file)
	const found = [...source.matchAll(/^export (?:type|interface) (\w+)\b/gm)]
		.map((match) => match[1])
		.filter(isPropsName)
		.map((name) => ({ name, file }))
	// A module that re-exports a style-function module names its types first.
	for (const target of starTargets(file)) found.push(...propsTypes(target))
	for (const match of source.matchAll(
		/^export (type )?\{([^}]*)\} from '([^']+)'/gm,
	)) {
		const target = resolveSource(file, match[3])
		for (const entry of match[2].split(',')) {
			const name = entry
				.trim()
				.replace(/^type\s+/, '')
				.split(/\s+as\s+/)
				.at(-1)
			if (name && isPropsName(name) && target)
				found.push({ name, file: target })
		}
	}
	return found
}
const pascal = (id) =>
	id
		.split('/')
		.at(-1)
		.split('-')
		.map((word) => word[0].toUpperCase() + word.slice(1))
		.join('')
// Where an agent reads the module's props: the primary type and the file that
// declares it, and how many more props types (parts, providers) sit beside it.
const propsPointer = (id, file) => {
	const types = propsTypes(file)
	if (!types.length) {
		const inline = [
			...read(file).matchAll(/^export function (\w+)\(\s*props\b/gm),
		].map((match) => match[1])
		const [source] = starTargets(file)
		if (source) return `\`${source}\` (no options)`
		return inline.length
			? `\`${file}\` (props inline on ${list(inline)})`
			: `\`${file}\` (exports only)`
	}
	const name = pascal(id)
	const primary =
		[
			`${name}Props`,
			`${name}ShellProps`,
			`${name}ChartProps`,
			`${name}RootProps`,
			`${name}Options`,
		]
			.map((wanted) => types.find((type) => type.name === wanted))
			.find(Boolean) ??
		types.find((type) => !/RootProviderProps$/.test(type.name)) ??
		types[0]
	const more = types.length - 1
	return `\`${primary.file}\` \`${primary.name}\`${more ? ` (+${more} more)` : ''}`
}
// A story named after the module, for its parts and state ownership.
const storyFiles = filesIn('stories').filter((file) =>
	/\.(stories|docs|preview)\.tsx$|-(docs|preview)\.tsx$/.test(file),
)
const storyFor = (id) => {
	const base = id.split('/').at(-1)
	return storyFiles
		.filter((file) =>
			[
				`${base}.stories.tsx`,
				`${base}-docs.tsx`,
				`${base}-preview.tsx`,
			].includes(path.basename(file)),
		)
		.sort((a, b) => a.length - b.length)
		.at(0)
}
const list = (names) => names.map((name) => `\`${name}\``).join(', ')
const dirNames = (directory, keep) =>
	readdirSync(path.join(root, directory), { withFileTypes: true })
		.filter(keep)
		.map((entry) => entry.name.replace(/\.tsx?$/, ''))
		.sort()

let catalog = `---
type: Index
title: Glaze component catalog
---

<!-- Generated by bun run skill:generate: purposes from scripts/discovery-groups.json, props from the source. -->

# Glaze catalog

Every public module, one line each: \`module\`: what it is for → the file and type that hold its
props, relative to the installed package root (see [find a component's props](../SKILL.md#find-a-component-and-its-props)).
Import \`@celados/glaze/<module>\`. \`stories/\`
paths are repository files (${repoUrl}/<path>), not in the package.
Style functions return props to spread on your own element; \`(+N more)\` counts the part,
provider and hook props types beside the primary one.
`
for (const group of groups) {
	catalog += `\n## ${group.title}\n\n${group.when}\n\n`
	for (const [id, purpose] of Object.entries(group.modules)) {
		const story = storyFor(id)
		catalog += `- \`${id}\`: ${purpose} → ${propsPointer(id, solidModules.get(id))}${story ? ` · \`${story}\`` : ''}\n`
	}
}
// Glaze's own primitives under src/primitives/. UI SDK primitives are imported
// directly from `@ui-sdk/solid/<name>` (peer dependency).
const primitiveFiles = filesIn('src/primitives')
const primitiveIds = primitiveFiles.map((file) => {
	const id = `primitives/${moduleId(file, 'src/primitives/')}`
	assertExported(id, file)
	return id
})
const ownPrimitives = primitiveFiles.map((file) =>
	moduleId(file, 'src/primitives/'),
)
assert.deepEqual(
	Object.keys(primitivePurposes).sort(),
	[...ownPrimitives].sort(),
	'Update scripts/discovery-primitives.json for src/primitives additions/removals',
)
for (const [id, purpose] of Object.entries(primitivePurposes))
	assert.ok(
		!purpose.includes('\n') && purpose.length <= 140,
		`discovery-primitives.json: ${id} needs a one-line purpose (≤ 140 characters)`,
	)
catalog += `
## Primitives (behavior, no look)

Import UI SDK primitives directly from \`@ui-sdk/solid/<name>\` (peer dependency; docs in \`node_modules/@ui-sdk/solid/docs/llms.txt\`) to compose a component yourself with \`stylex/<name>\` and \`motion/<name>\` ([the layers](../SKILL.md#the-four-layers)). Glaze's own primitives under \`@celados/glaze/primitives/<name>\`, documented in their source (\`src/primitives/<name>.ts(x)\`):

${ownPrimitives.map((id) => `- \`primitives/${id}\`: ${primitivePurposes[id]}`).join('\n')}

To build a primitive of your own: \`@ui-sdk/core\` (\`definePrimitive\`, \`createChange\`, the behaviors) with \`createParts\` from \`@ui-sdk/solid/primitive\`, tested with \`@ui-sdk/core/testing\` ([a primitive of your own](../SKILL.md#a-primitive-of-your-own)).
`
const patterns = (category) =>
	dirNames(`patterns/${category}`, (entry) => entry.isDirectory())
const agents = dirNames('patterns/agents', (entry) => /\.tsx$/.test(entry.name))
catalog += `
## Patterns (copy-in source, not package exports)

Repository source under \`patterns/\` (${repoUrl}/patterns): copy a folder into the app and
adapt it; Glaze makes no stability promise for it. A pattern imports the library only through
\`@celados/glaze/*\`, and other patterns relatively (copy those along). Shared helpers are in
\`patterns/shared/\`. Blocks (\`patterns/blocks/<name>/\`): ${list(patterns('blocks'))}.
Screens (\`patterns/screens/<name>/\`): ${list(patterns('screens'))}. Effects
(\`patterns/effects/<name>/\`): ${list(patterns('effects'))}. Agent interfaces, one kit
(\`patterns/agents/<name>.tsx\`): ${list(agents)}.
`

const outputs = new Map([['catalog.md', catalog]])
const expected = [...outputs.keys(), ...handWritten].sort()
const present = readdirSync(path.join(root, directory)).sort()
if (check) {
	assert.deepEqual(
		present,
		expected,
		`${directory} holds only the generated catalog and the hand-written guides`,
	)
	for (const [filename, content] of outputs)
		assert.equal(
			read(`${directory}/${filename}`),
			content,
			`${directory}/${filename} is stale; run bun run skill:generate`,
		)
} else
	for (const [filename, content] of outputs)
		writeFileSync(path.join(root, directory, filename), content)
// Every relative link in the skill must resolve inside skills/glaze, and its
// anchor must name a heading there (GitHub's slugs).
const markdown = new Map()
for (const file of readdirSync(path.join(root, skill), { recursive: true }))
	if (file.endsWith('.md')) {
		const from = `${skill}/${file}`
		markdown.set(from, outputs.get(path.basename(file)) ?? read(from))
	}
const slugs = (text) =>
	new Set(
		text
			.replace(/^```[\s\S]*?^```/gm, '')
			.split('\n')
			.filter((line) => /^#{1,6} /.test(line))
			.map((line) =>
				line
					.replace(/^#+ /, '')
					.trim()
					.toLowerCase()
					.replace(/[^\p{L}\p{N}\s_-]/gu, '')
					.replace(/\s/g, '-'),
			),
	)
const brokenLinks = []
for (const [from, text] of markdown)
	for (const [, target, anchor] of text.matchAll(
		/\]\(([^)#\s]*)(?:#([^)\s]*))?\)/g,
	)) {
		if (/^[a-z]+:/.test(target)) continue
		const resolved = target
			? path.posix.normalize(path.posix.join(path.posix.dirname(from), target))
			: from
		const ok =
			resolved.startsWith(`${skill}/`) &&
			existsSync(path.join(root, resolved)) &&
			(!anchor ||
				(markdown.has(resolved) && slugs(markdown.get(resolved)).has(anchor)))
		if (!ok)
			brokenLinks.push(`${from} → ${target}${anchor ? `#${anchor}` : ''}`)
	}
assert.deepEqual(
	brokenLinks,
	[],
	'Skill links must resolve inside skills/glaze to an existing heading (use a package path or a GitHub URL)',
)
console.log(
	`${check ? 'Verified' : 'Generated'} the catalog of ${solidModules.size + primitiveIds.length} public modules across ${groups.length} groups`,
)
