// The UI SDK migration's registry gate (docs/ui-sdk-migration/plan.md §5):
// the per-component docs/ui-sdk-migration/map/<name>.json files are the
// manifest of rebuilt components, and every collector that globs a directory
// (the hydration app, the pending-values probe, the conformance specs) is held
// to it here, so a file that goes missing fails lint instead of leaving a
// suite silently smaller.
//
//   - Each rebuilt component has every file in `requirements` (and its
//     conformance spec calls `runContract`, read through the AST). A
//     requirement is waived only by `exempt: { <kind>: "<reason>" }` in its
//     map file (schema-checked by map.schema.json; a waiver for a file that
//     exists fails, so waivers do not outlive their reason).
//   - The reverse: every file in a registry directory is named as that
//     directory expects and belongs to a rebuilt component (or, in the
//     directories that predate the migration, to a `legacy` name below);
//     fixtures and specs exist in pairs; every seam has a map file.
//   - A rebuilt component cannot vanish: the set of map files may only grow
//     from the merge base (`GLAZE_LEDGER_BASE`, else the pull request's base,
//     else origin/next).
//
// A component task never edits this file; the dispatcher prunes `legacy`.
import { spawnSync } from 'node:child_process'
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import path from 'node:path'

import { mapDir, readEntries } from './migration-data.mjs'
import { isMain, parse, visit } from './source-ast.mjs'

const name = '[a-z][a-z0-9-]*'

/** The base branch the manifest may only grow from. */
export const baseRef = (env = process.env) =>
	env.GLAZE_LEDGER_BASE ??
	(env.GITHUB_BASE_REF ? `origin/${env.GITHUB_BASE_REF}` : 'origin/next')

/**
 * What a rebuilt component must have, by exemption kind: the files, and for
 * `contract` the call that makes the spec run.
 */
export const requirements = {
	domContract: (n) => [`docs/ui-sdk-migration/dom-contract/${n}.json`],
	contract: (n) => [`tests/conformance/${n}.contract.ts`],
	hydration: (n) => [
		`tests/ssr/hydration/components/${n}.tsx`,
		`tests/ssr/hydration/components/${n}.spec.ts`,
	],
	pendingValues: (n) => [
		`stories/previews/pending-values/${n}.tsx`,
		`tests/storybook/pending-values/${n}.spec.ts`,
	],
	ssr: (n) => [`tests/ssr/components/${n}.test.tsx`],
	record: (n) => [`docs/ui-sdk-migration/components/${n}.md`],
}

/**
 * Hydration fixtures and pending-values cases written before the migration, for
 * components not rebuilt yet. A name here that has a map file is ignored (the
 * rebuilt rules hold its files; self-test "legacy names pass"), so the list
 * prunes itself in effect; the dispatcher deletes such names when convenient.
 */
export const legacy = {
	hydration: ['accordion', 'card', 'text-motion'],
	pendingValues: [],
}

/**
 * Glaze's own components with no UI SDK counterpart, so no map file: their
 * registry files (fixtures, server tests) are owned by the component itself.
 */
export const own = [
	'badge',
	'banner',
	'cartesian-charts',
	'chart-aux',
	'chart-loading',
	'chat-message',
	'hierarchy-charts',
	'kbd',
	'markdown',
	'marquee',
	'nav-menu',
	'polar-charts',
	'area-chart',
	'radial-chart',
	'spinner',
	'stat-flow',
	'status-glyph',
	'surface',
	'table',
	'thinking-indicator',
	'thinking-steps',
	'toc',
	'file-thumbnail',
	'video-player',
	// The Steps pattern (patterns/blocks/steps): UI SDK has no stepper.
	'steps',
	// Not a component: `region()` (tokens/regions), server-rendered and hydrated
	// with a Select inside (docs/color-regions.md).
	'regions',
]

/**
 * The registry directories: each file's name must match one pattern, whose
 * first group is the component; `kind` names its legacy list, `shared` the
 * directory's own infrastructure files, `open` a directory whose files need no
 * map file.
 */
export const registries = [
	// The primitive layer re-exports every UI SDK entry, styled component or
	// not, beside Glaze's own primitives (a `.tsx` one renders, like `pending`).
	{ dir: 'src/primitives', patterns: [`^(${name})\\.tsx?$`], open: true },
	{ dir: mapDir, patterns: [`^(${name})\\.json$`], manifest: true },
	{
		dir: 'docs/ui-sdk-migration/dom-contract',
		patterns: [`^(${name})\\.json$`],
	},
	{
		dir: 'docs/ui-sdk-migration/components',
		patterns: [`^(${name})\\.md$`, `^(${name})-frames\\.json$`],
		shared: ['_card.md'],
	},
	{
		dir: 'tests/conformance',
		patterns: [`^(${name})\\.contract\\.ts$`],
		shared: ['contract.ts', 'runner.spec.ts'],
	},
	{
		dir: 'tests/ssr/hydration/components',
		patterns: [`^(${name})\\.tsx$`, `^(${name})\\.spec\\.ts$`],
		kind: 'hydration',
	},
	{
		dir: 'stories/previews/pending-values',
		patterns: [`^(${name})\\.tsx$`],
		kind: 'pendingValues',
	},
	{
		dir: 'tests/storybook/pending-values',
		patterns: [`^(${name})\\.spec\\.ts$`],
		kind: 'pendingValues',
	},
	{ dir: 'tests/ssr/components', patterns: [`^(${name})\\.test\\.tsx$`] },
]

const git = (root, ...args) => {
	const result = spawnSync('git', args, { cwd: root, encoding: 'utf8' })
	return result.status === 0 ? result.stdout : undefined
}

/** True when the file calls `runContract(...)` as a top-level statement. */
export function callsRunContract(file, source) {
	const { program } = parse(file, source)
	let imported = false
	visit(program, (node) => {
		if (
			node.type === 'ImportDeclaration' &&
			node.source.value === './contract' &&
			node.specifiers.some(
				(s) =>
					s.type === 'ImportSpecifier' &&
					s.local.name === 'runContract' &&
					s.importKind !== 'type',
			)
		)
			imported = true
	})
	return (
		imported &&
		program.body.some(
			(statement) =>
				statement.type === 'ExpressionStatement' &&
				statement.expression.type === 'CallExpression' &&
				statement.expression.callee.type === 'Identifier' &&
				statement.expression.callee.name === 'runContract' &&
				statement.expression.arguments.length > 0,
		)
	)
}

/** The map files at the merge base with `ref`, or `{ note }`. */
export function baseManifest(root, ref) {
	const fork = git(root, 'merge-base', 'HEAD', ref)?.trim()
	if (!fork) return { note: `no merge base with ${ref}` }
	const listing = git(root, 'ls-tree', '--name-only', `${fork}:${mapDir}`)
	return {
		fork,
		names: (listing ?? '')
			.split('\n')
			.filter((file) => /\.json$/.test(file))
			.map((file) => file.slice(0, -'.json'.length)),
	}
}

/** Every problem with the registries under `root`. */
export function check(root = process.cwd(), ref = baseRef(), names = legacy) {
	const exists = (file) => existsSync(path.join(root, file))
	const read = (file) => readFileSync(path.join(root, file), 'utf8')
	const problems = []
	const notes = []
	const { entries, problems: unread } = readEntries(root, mapDir)
	problems.push(...unread)
	const rebuilt = new Set(entries.map(([n]) => n))

	// Each rebuilt component has its files, or a reasoned waiver.
	for (const [component, mapFile, data] of entries) {
		const exempt = data.exempt ?? {}
		for (const [kind, reason] of Object.entries(exempt)) {
			if (!(kind in requirements))
				problems.push(
					`${mapFile}: exempt.${kind} is not a requirement (${Object.keys(requirements).join(', ')})`,
				)
			else if (typeof reason !== 'string' || !/\S/.test(reason))
				problems.push(`${mapFile}: exempt.${kind} needs a reason`)
		}
		for (const [kind, files] of Object.entries(requirements)) {
			const missing = files(component).filter((file) => !exists(file))
			if (kind in exempt) {
				if (missing.length < files(component).length)
					problems.push(
						`${mapFile}: exempt.${kind} waives ${files(component).join(' + ')}, but ${files(component).filter(exists).join(' + ')} exists; write the rest and drop the exemption, or delete it`,
					)
				continue
			}
			for (const file of missing)
				problems.push(
					`${file} is missing: ${component} is rebuilt (${mapFile}); write it, or waive it with exempt.${kind} and the reason`,
				)
		}
		if (
			data.uiSdk?.seam &&
			data.uiSdk.seam !== `src/primitives/${component}.ts`
		)
			problems.push(
				`${mapFile}: uiSdk.seam is ${data.uiSdk.seam}; the seam is src/primitives/${component}.ts`,
			)
		const contract = requirements.contract(component)[0]
		if (!('contract' in exempt) && exists(contract)) {
			try {
				if (!callsRunContract(contract, read(contract)))
					problems.push(
						`${contract}: never calls runContract(...) from './contract' at the top level, so it tests nothing`,
					)
			} catch (error) {
				problems.push(error.message)
			}
		}
	}

	// The reverse: every registry file is well named and owned.
	for (const registry of registries) {
		const absolute = path.join(root, registry.dir)
		if (!existsSync(absolute)) continue
		const allowed = new Set(names[registry.kind] ?? [])
		for (const entry of readdirSync(absolute, { withFileTypes: true })) {
			const file = `${registry.dir}/${entry.name}`
			if (registry.shared?.includes(entry.name)) continue
			if (entry.isDirectory()) {
				problems.push(`${file}: no directories here`)
				continue
			}
			const owner = registry.patterns
				.map((pattern) => entry.name.match(new RegExp(pattern))?.[1])
				.find(Boolean)
			if (!owner) {
				problems.push(
					`${file}: not a registry file name (${registry.patterns.join(' or ')})`,
				)
				continue
			}
			if (registry.manifest || registry.open) continue
			if (!rebuilt.has(owner) && !allowed.has(owner) && !own.includes(owner)) {
				problems.push(
					`${file}: ${owner} has no ${mapDir}/${owner}.json, so nothing requires or reads this file`,
				)
			}
		}
	}
	// Legacy names still need both halves; a legacy name with no files is stale.
	for (const [kind, list] of Object.entries(names)) {
		for (const n of list) {
			if (rebuilt.has(n)) continue
			const files = requirements[kind](n)
			const present = files.filter(exists)
			if (!present.length)
				problems.push(
					`scripts/lint-migration-registry.mjs: legacy.${kind} lists ${n}, which has no files; drop it`,
				)
			else if (present.length !== files.length)
				for (const file of files.filter((f) => !exists(f)))
					problems.push(`${file} is missing: its pair ${present[0]} exists`)
		}
	}

	// A rebuilt component cannot vanish.
	const manifest = baseManifest(root, ref)
	if (manifest.note) notes.push(`vanish check skipped: ${manifest.note}`)
	else
		for (const n of manifest.names)
			if (!rebuilt.has(n))
				problems.push(
					`${mapDir}/${n}.json is gone since ${ref} (${manifest.fork.slice(0, 8)}); a rebuilt component cannot leave the manifest`,
				)

	return { problems, notes, rebuilt: rebuilt.size }
}

if (isMain(import.meta.url)) {
	const result = check()
	for (const note of result.notes) console.log(note)
	if (result.problems.length) {
		console.error(result.problems.join('\n'))
		process.exitCode = 1
	}
	console.log(`Migration registry: ${result.rebuilt} rebuilt components`)
}
