// Fills a component card (docs/ui-sdk-migration/components/_card.md, plan
// §7.1) with what the repository can tell about one component:
//   bun scripts/migration-card.mjs <name>           print the card
//   bun scripts/migration-card.mjs <name> --write   write components/<name>.md
//                                                   (never over an existing one)
// Derived: the UI SDK page and entry (by name, or the known renames below), a
// twin suggestion by the page's anatomy, the budget size from plan.md §7.3,
// the styled, style and motion files, the stories and the specs that open
// them, the importers in src/ (outside the headless layer), patterns/,
// stories/ and examples/ of the styled module or of its headless component,
// and the library components it composes and that compose it, each with its
// rebuilt state (a map/<name>.json), so the dispatcher can order work.
// Imports are read with scripts/source-ast.mjs. The dispatcher completes the
// rest (traps, layout-changing props) before dispatch.
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import path from 'node:path'

import { mapDir } from './migration-data.mjs'
import { importsOf, isMain } from './source-ast.mjs'

export const cardTemplate = 'docs/ui-sdk-migration/components/_card.md'

/** Glaze modules whose UI SDK page has another name (plan §2, "renamed"). */
const pages = {
	'radio-group': 'radio',
	'rating-group': 'rating',
	'segment-group': 'segmented-control',
	'pin-input': 'otp-input',
	'tags-input': 'token-input',
	'tree-view': 'tree',
	'file-upload': 'file-input',
}

const code = (text) => `\`${text}\``
const list = (items, empty = 'none found') =>
	items.length
		? items.map((item) => `- ${code(item)}`).join('\n')
		: `- ${empty}`

function walk(root, dir, out = []) {
	const absolute = path.join(root, dir)
	if (!existsSync(absolute)) return out
	for (const entry of readdirSync(absolute, { withFileTypes: true })) {
		const rel = path.posix.join(dir, entry.name)
		if (entry.isDirectory()) {
			if (entry.name !== 'node_modules') walk(root, rel, out)
		} else if (/\.(tsx?|mjs)$/.test(entry.name)) out.push(rel)
	}
	return out
}

/**
 * The library component a specifier of `file` reaches: `src/components/<x>`
 * (styled) or `src/headless/components/<x>/…` (its Ark component), by relative
 * path or `@celados/glaze/<x>` / `@celados/glaze/headless/<x>`; else null.
 */
export function componentOf(file, specifier) {
	let target
	if (specifier.startsWith('.'))
		target = path.posix.join(path.posix.dirname(file), specifier)
	else if (specifier.startsWith('@celados/glaze/headless/'))
		target = `src/headless/components/${specifier.slice('@celados/glaze/headless/'.length)}`
	else if (specifier.startsWith('@celados/glaze/'))
		target = `src/components/${specifier.slice('@celados/glaze/'.length)}`
	else return null
	const styled = target.match(/^src\/components\/([a-z][a-z0-9-]*)(\.tsx?)?$/)
	if (styled) return { name: styled[1], layer: 'styled' }
	const headless = target.match(
		/^src\/headless\/components\/([a-z][a-z0-9-]*)(\/|$)/,
	)
	if (headless) return { name: headless[1], layer: 'headless' }
	return null
}

/** The values the card's `{{placeholders}}` take for `name`. */
export function cardValues(name, root = process.cwd()) {
	const read = (file) => readFileSync(path.join(root, file), 'utf8')
	const exists = (file) => existsSync(path.join(root, file))
	const page = pages[name] ?? name
	const docsFile = `node_modules/@ui-sdk/solid/docs/components/${page}.md`
	const docs = exists(docsFile) ? read(docsFile) : ''

	// The twin, by UI SDK's anatomy (docs/ui-sdk-migration/ui-sdk-dom.json): rows
	// with a selection indicator are a list (Select); content opened by a
	// trigger is a popup (Popover); items, panels or tabs are a composite
	// (Tabs); anything else is a control (Switch). A suggestion: the
	// dispatcher confirms it.
	const sdkDom = JSON.parse(read('docs/ui-sdk-migration/ui-sdk-dom.json'))
	const parts = Object.keys(sdkDom.components[page]?.parts ?? {})
	const has = (pattern) => parts.some((part) => pattern.test(part))
	const twin = !parts.length
		? 'none: UI SDK has no page of this name (a gap component, plan §6 phase 4; or a rename to add in this script)'
		: has(/ItemIndicator$/)
			? 'Select (a list component)'
			: has(/Content$/) && has(/Trigger$/)
				? 'Popover (a popup with CSS motion)'
				: has(/(Item|Panel|Tab|List)$/)
					? 'Tabs (a composite with an indicator)'
					: 'Switch (a simple control)'

	const plan = read('docs/ui-sdk-migration/plan.md')
	const size =
		[...plan.matchAll(/^\| (S|M|L|XL) +\| ([^|]+)\|/gm)].find(([, , names]) =>
			names
				.split(',')
				.map((n) => n.trim())
				.includes(name),
		)?.[1] ?? '?'
	const points = { S: 1, M: 3, L: 8, XL: 15 }[size]

	const styled = `src/components/${name}.tsx`
	const styles = walk(root, 'src/styles').filter((file) =>
		new RegExp(`/${name}(-[\\w-]+)?\\.stylex\\.ts$`).test(file),
	)
	const motion = walk(root, 'src/motion').filter((file) =>
		new RegExp(`/${name}(-[\\w-]+)?\\.ts$`).test(file),
	)
	const stories = walk(root, 'stories').filter((file) =>
		new RegExp(`/${name}(-[\\w-]+)?(\\.stories)?\\.tsx$`).test(file),
	)
	const storyIds = new RegExp(
		`['"\`]fluid-${name.replaceAll('-', '')}--|['"\`]fluid-${name}--`,
	)
	const tests = walk(root, 'tests')
		.filter((file) => /\.(spec|contract)\.ts$/.test(file))
		.filter(
			(file) =>
				new RegExp(`/${name}(-[\\w-]+)?\\.(spec|contract)\\.ts$`).test(file) ||
				storyIds.test(read(file)),
		)

	// Who reaches this component (its styled module or its headless
	// component), and what its styled module reaches, read from the imports.
	const reached = (file) => {
		try {
			return importsOf(root, file)
				.map(({ specifier }) => componentOf(file, specifier))
				.filter(Boolean)
		} catch {
			return []
		}
	}
	const headlessSource = /^src\/headless\//
	const importers = ['src', 'patterns', 'stories', 'examples']
		.flatMap((dir) => walk(root, dir))
		.filter((file) => file !== styled && !headlessSource.test(file))
		.filter((file) => reached(file).some((target) => target.name === name))
		.sort()
	const rebuiltState = (other) =>
		exists(`${mapDir}/${other}.json`) ? 'rebuilt' : 'not rebuilt'
	const describe = (entries) =>
		[...entries]
			.sort(([a], [b]) => a.localeCompare(b))
			.map(
				([other, layers]) =>
					`- ${code(other)}: ${rebuiltState(other)} (through ${[...layers].sort().join(' and ')})`,
			)
	// Support modules in src/components, not components.
	const support = new Set(['icons', 'motion'])
	const collect = (pairs) => {
		const out = new Map()
		for (const [other, layer] of pairs) {
			if (other === name || support.has(other)) continue
			if (!out.has(other)) out.set(other, new Set())
			out.get(other).add(layer)
		}
		return out
	}
	const composes = collect(
		exists(styled)
			? reached(styled).map(({ name: other, layer }) => [
					other,
					layer === 'styled' ? 'its styled module' : 'its headless component',
				])
			: [],
	)
	const usedBy = collect(
		walk(root, 'src/components')
			.filter((file) => /^src\/components\/[a-z][a-z0-9-]*\.tsx$/.test(file))
			.flatMap((file) =>
				reached(file)
					.filter((target) => target.name === name)
					.map(({ layer }) => [
						file.slice('src/components/'.length, -'.tsx'.length),
						layer === 'styled' ? 'the styled module' : 'the headless component',
					]),
			),
	)

	return {
		name,
		Title: name
			.split('-')
			.map((part) => part[0].toUpperCase() + part.slice(1))
			.join(' '),
		entry: docs ? code(`@ui-sdk/solid/${page}`) : 'none',
		docs: docs ? code(docsFile) : 'none',
		twin,
		size: points
			? `${size} (${points} points, plan §7.3)`
			: '? (not in plan §7.3)',
		styled: exists(styled) ? code(styled) : `${code(styled)} (missing)`,
		styles: styles.map(code).join(', ') || 'none',
		motion: motion.map(code).join(', ') || 'none',
		stories: stories.map(code).join(', ') || 'none found',
		tests: tests.map(code).join(', ') || 'none found',
		importers: list(importers, 'none'),
		composes: describe(composes).join('\n') || '- none',
		usedBy: describe(usedBy).join('\n') || '- none',
	}
}

/** The card for `name`, rendered from the template. */
export function renderCard(name, root = process.cwd()) {
	const values = cardValues(name, root)
	return readFileSync(path.join(root, cardTemplate), 'utf8').replace(
		/\{\{(\w+)\}\}/g,
		(match, key) => values[key] ?? match,
	)
}

if (isMain(import.meta.url)) {
	const [name, flag] = process.argv.slice(2)
	if (!name || !/^[a-z][a-z0-9-]*$/.test(name)) {
		console.error('usage: bun scripts/migration-card.mjs <module> [--write]')
		process.exitCode = 1
	} else {
		const card = renderCard(name)
		const target = `docs/ui-sdk-migration/components/${name}.md`
		if (flag !== '--write') process.stdout.write(card)
		else if (existsSync(target)) {
			console.error(`${target} exists: it is that component's record`)
			process.exitCode = 1
		} else {
			writeFileSync(target, card)
			console.log(`wrote ${target}`)
		}
	}
}
