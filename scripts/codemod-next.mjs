// The downstream codemod for the UI SDK line (prototype;
// docs/ui-sdk-migration/downstream-migration.md). It reads its rules from the
// tables in docs/ui-sdk-migration/downstream-renames.md, so the table is the one
// source: a row whose replacement is one module or one identifier is applied,
// a row in prose (`removed: …`, a call of another shape) is reported at the
// import or the call for a human. After it, the type checker reports the rest.
//
//   node scripts/codemod-next.mjs [--write] <file or directory>...
//
// Without --write it prints what it would change and the notes; with it, it
// rewrites the files in place. It reads source with oxc-parser and edits text by
// position, so formatting outside the edited spans is kept.
import {
	existsSync,
	readFileSync,
	readdirSync,
	statSync,
	writeFileSync,
} from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { parseSync } from 'oxc-parser'

import { jsxPass } from './codemod-next-jsx.mjs'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const glaze = '@celados/glaze/'
const sourcePattern = /\.(tsx?|mts|cts|m?jsx?|cjs)$/

// ---------------------------------------------------------------------------
// Rules from the table.

/** Backticked spans of a table cell, in order. */
const spans = (cell) =>
	[...cell.matchAll(/`([^`]+)`/g)].map((match) => match[1])
const isIdentifier = (text) => /^[A-Za-z_$][\w$]*$/.test(text)
const callName = (text) => /^([A-Za-z_$][\w$]*)\(/.exec(text)?.[1]

/** The rows of every table under a `## ` heading, as [old, new] cells. */
function tables(markdown) {
	const sections = new Map()
	let heading = ''
	for (const line of markdown.split('\n')) {
		if (line.startsWith('## ')) heading = line.slice(3).trim()
		const cells = line
			.split(/(?<!\\)\|/)
			.slice(1, -1)
			.map((cell) => cell.trim())
		if (cells.length !== 2 || /^-+$/.test(cells[0]) || /^Old /.test(cells[0]))
			continue
		if (!sections.has(heading)) sections.set(heading, [])
		sections.get(heading).push(cells)
	}
	return sections
}

/**
 * The rules: per old module, the module it moves to (or a note), per symbol of
 * it a move, a rename or a note; option keys renamed per call; the exported
 * motion modules.
 */
export function loadRules(
	markdown = readFileSync(
		path.join(root, 'docs/ui-sdk-migration/downstream-renames.md'),
		'utf8',
	),
) {
	const modules = new Map() // old module -> { to?, note?, symbols: Map }
	const patterns = [] // { prefix, note }
	const renames = new Map() // old identifier -> { to, module? }
	const callNotes = new Map() // function name -> note
	const optionKeys = new Map() // function name -> Map(old key -> new key)
	const namespaces = new Map() // old module -> namespace -> member -> rule
	let motionModules = null
	const sections = tables(markdown)
	const entry = (module) => {
		if (!modules.has(module)) modules.set(module, { symbols: new Map() })
		return modules.get(module)
	}
	for (const [heading, rows] of sections) {
		if (heading === 'Module paths' || heading.startsWith('Component modules'))
			for (const [oldCell, newCell] of rows) {
				const [oldModule, ...oldRest] = spans(oldCell)
				if (!oldModule?.startsWith(glaze)) continue
				const prose = !newCell.startsWith('`')
				const [newModule, newSymbol, ...extra] = spans(newCell)
				const note = newCell.replace(/\s+/g, ' ')
				if (/^Only the listed modules/.test(newCell)) {
					motionModules = new Set(spans(newCell))
					continue
				}
				if (oldModule.includes('<name>')) {
					patterns.push({
						prefix: oldModule.slice(0, oldModule.indexOf('<name>')),
						note,
					})
					continue
				}
				// `module` (`symbol`) describes the module, not a symbol row.
				const symbols = /^`[^`]+`\s*\(/.test(oldCell) ? [] : oldRest
				if (!symbols.length) {
					const rule = entry(oldModule)
					if (prose || !newModule?.startsWith(glaze)) rule.note = note
					else rule.to = newModule
					continue
				}
				for (const old of symbols) {
					const name = callName(old) ?? old
					if (!isIdentifier(name)) continue
					// `rewritten: …`: the JSX pass rewrites its elements and reports
					// what it cannot; the import follows what is left.
					if (/^rewritten/.test(newCell)) {
						entry(oldModule).symbols.set(name, { jsx: true, note })
						continue
					}
					const target =
						newModule?.startsWith(glaze) && !prose ? newModule : undefined
					const sameCall = callName(old) && newSymbol === old
					const renamed =
						symbols.length === 1 && newSymbol && isIdentifier(newSymbol)
							? newSymbol
							: undefined
					const simple =
						target &&
						!callName(old) &&
						(newSymbol === undefined ||
							renamed !== undefined ||
							symbols.length > 1)
					entry(oldModule).symbols.set(name, {
						to: target && (simple || sameCall) ? target : undefined,
						as: renamed && renamed !== name ? renamed : undefined,
						note: (simple || sameCall) && !extra.length ? undefined : note,
					})
				}
			}
		if (heading === 'Ark namespace components')
			for (const [oldCell, newCell] of rows) {
				const [oldModule, part] = spans(oldCell)
				const match = /^([\w$]+)\.([\w$]+)$/.exec(part ?? '')
				if (!oldModule?.startsWith(glaze) || !match) continue
				const [newModule, newName] = spans(newCell)
				const prose = !newCell.startsWith('`')
				if (!namespaces.has(oldModule)) namespaces.set(oldModule, new Map())
				const members = namespaces.get(oldModule)
				if (!members.has(match[1])) members.set(match[1], new Map())
				members.get(match[1]).set(match[2], {
					to: prose ? undefined : newModule,
					name: prose ? undefined : newName,
					folded: /^folded/.test(newCell),
					note: newCell.replace(/\s+/g, ' '),
				})
			}
		if (heading === 'Motion calls')
			for (const [oldCell, newCell] of rows) {
				const oldSpans = spans(oldCell)
				const [oldFirst] = oldSpans
				const [newFirst] = spans(newCell)
				const note = newCell.replace(/\s+/g, ' ')
				// Types or values renamed: `Old`, `Other` (`motion/x`) | `New`.
				if (
					oldSpans.every(
						(span) => isIdentifier(span) || span.startsWith('motion/'),
					)
				) {
					const module = oldSpans.find((span) => span.startsWith('motion/'))
					const names = oldSpans.filter(isIdentifier)
					for (const old of names)
						if (
							newCell.startsWith('removed') ||
							names.length > 1 ||
							!isIdentifier(newFirst ?? '')
						)
							renames.set(old, { note })
						else
							renames.set(old, {
								to: newFirst,
								module: module ? `${glaze}${module}` : undefined,
							})
					continue
				}
				const name = callName(oldFirst ?? '')
				if (!name) continue
				// Option keys: `fooClass` becomes `foo` where the new call lists it.
				const keys = (text) =>
					[
						...(/\{([^}]*)\}/.exec(text)?.[1] ?? '').matchAll(
							/([A-Za-z_$][\w$]*)\??/g,
						),
					].map((match) => match[1])
				const newKeys = new Set(keys(newFirst ?? ''))
				const map = new Map()
				for (const key of keys(oldFirst))
					if (key.endsWith('Class') && newKeys.has(key.slice(0, -5)))
						map.set(key, key.slice(0, -5))
				if (map.size) {
					optionKeys.set(
						name,
						new Map([...(optionKeys.get(name) ?? []), ...map]),
					)
				}
				const previous = callNotes.get(name)
				callNotes.set(name, previous ? `${previous} Also: ${note}` : note)
			}
	}
	return {
		modules,
		patterns,
		renames,
		callNotes,
		optionKeys,
		motionModules,
		namespaces,
	}
}

// ---------------------------------------------------------------------------
// What the new package exports, for the check after the rewrite.

const manifest = JSON.parse(
	readFileSync(path.join(root, 'package.json'), 'utf8'),
)
const exportTarget = (module) => {
	const subpath = `./${module.slice('@celados/'.length).replace(/^glaze\/?/, '')}`
	if (manifest.exports[subpath]) return manifest.exports[subpath]
	// The longest pattern first; a `*` may sit anywhere (`./tokens/brands/*.stylex`).
	for (const pattern of Object.keys(manifest.exports)
		.filter((key) => key.includes('*'))
		.sort((a, b) => b.length - a.length)) {
		const [before, after] = pattern.split('*')
		if (
			!subpath.startsWith(before) ||
			!subpath.endsWith(after) ||
			subpath.length < pattern.length - 1
		)
			continue
		const name = subpath.slice(before.length, subpath.length - after.length)
		if (!name || name.includes('/')) continue
		return manifest.exports[pattern].replace('*', name)
	}
}
const exportCache = new Map()
/**
 * The names a source file exports (name -> 'value' or 'type'), through
 * `export … from` re-exports; null if unknown.
 */
function exportsOf(file, seen = new Set()) {
	if (exportCache.has(file)) return exportCache.get(file)
	if (!existsSync(file) || seen.has(file)) return null
	seen.add(file)
	const names = new Map()
	const add = (name, kind) => {
		if (names.get(name) !== 'value') names.set(name, kind)
	}
	const { program } = parseSync(file, readFileSync(file, 'utf8'))
	const resolve = (specifier) =>
		['.ts', '.tsx', '/index.ts', '/index.tsx']
			.map((ext) => path.resolve(path.dirname(file), specifier) + ext)
			.find(existsSync)
	for (const node of program.body) {
		if (node.type === 'ExportAllDeclaration') {
			if (node.exported)
				add(node.exported.name, node.exportKind === 'type' ? 'type' : 'value')
			else if (node.source.value.startsWith('.')) {
				const inner = exportsOf(resolve(node.source.value), seen)
				if (inner) for (const [name, kind] of inner) add(name, kind)
			} else return exportCache.set(file, null).get(file) // a package's names: unknown here
		}
		if (node.type !== 'ExportNamedDeclaration') continue
		for (const specifier of node.specifiers ?? [])
			add(
				specifier.exported.name ?? specifier.exported.value,
				node.exportKind === 'type' || specifier.exportKind === 'type'
					? 'type'
					: 'value',
			)
		const declaration = node.declaration
		if (!declaration) continue
		const kind =
			node.exportKind === 'type' ||
			/^TS(TypeAlias|Interface)Declaration$/.test(declaration.type)
				? 'type'
				: 'value'
		if (declaration.id?.name) add(declaration.id.name, kind)
		for (const declarator of declaration.declarations ?? [])
			if (declarator.id?.name) add(declarator.id.name, kind)
	}
	exportCache.set(file, names)
	return names
}
/**
 * Its exported names (name -> kind), null when they cannot be known, undefined
 * when it is no public module.
 */
const moduleExports = (module) => {
	const target = exportTarget(module)
	if (!target || !existsSync(path.join(root, target))) return undefined
	return exportsOf(path.join(root, target))
}
const notPublic = (module) =>
	`${module} is not a public module of this release (a typecheck can still pass when a 0.33 copy is hoisted in node_modules; the bundle fails): see docs/ui-sdk-migration/downstream-migration.md#the-type-checker-blind-spot`

// ---------------------------------------------------------------------------
// The transform.

function walk(node, visit, parent = null, key = null, ancestors = []) {
	if (!node || typeof node.type !== 'string') return
	visit(node, parent, key, ancestors)
	ancestors.push(node)
	for (const [field, value] of Object.entries(node)) {
		if (field === 'parent') continue
		if (Array.isArray(value))
			for (const child of value) walk(child, visit, node, field, ancestors)
		else if (value && typeof value === 'object')
			walk(value, visit, node, field, ancestors)
	}
	ancestors.pop()
}

/**
 * An identifier that reads a binding (not a property name, a key or an
 * attribute).
 */
const isReference = (node, parent, key) => {
	if (!parent) return true
	if (
		(parent.type === 'MemberExpression' ||
			parent.type === 'JSXMemberExpression') &&
		key === 'property'
	)
		return parent.computed === true
	if (
		(parent.type === 'Property' ||
			parent.type === 'MethodDefinition' ||
			parent.type === 'PropertyDefinition' ||
			parent.type === 'TSPropertySignature') &&
		key === 'key'
	)
		return (
			parent.computed === true ||
			(parent.type === 'Property' && parent.shorthand)
		)
	if (parent.type === 'TSQualifiedName' && key === 'right') return false
	if (parent.type === 'JSXAttribute') return false
	if (
		/^Import|^Export/.test(parent.type) &&
		parent.type !== 'ExportDefaultDeclaration'
	)
		return false
	return true
}
/** Inside a type (an annotation, an alias, a `typeof` query). */
const inType = (ancestors) =>
	ancestors.some(
		(node) =>
			/^TS/.test(node.type) &&
			!/^TS(As|Satisfies|NonNull|Instantiation)Expression$/.test(node.type) &&
			node.type !== 'TSEnumDeclaration' &&
			node.type !== 'TSModuleDeclaration',
	)

/**
 * Rewrites one source. Returns the new code and the notes (`line: message`) for
 * a human; the code is unchanged when nothing applies.
 */
export function transform(code, filename, rules = loadRules()) {
	const { program } = parseSync(filename, code)
	const edits = [] // { start, end, text, rank, build? }
	const notes = []
	const lineOf = (offset) => code.slice(0, offset).split('\n').length
	const noteAt = (offset, message) =>
		notes.push(`${lineOf(offset)}: ${message}`)
	const note = (node, message) => noteAt(node.start, message)
	const edit = (start, end, text, rank = 0) =>
		edits.push({ start, end, text, rank })
	const renameLocal = new Map() // local name -> new name, for references
	const calls = new Map() // local name of an imported function -> its imported name

	// The old Glaze imports, by local name, and how each is referenced.
	const bindings = new Map()
	const glazeImports = program.body.filter(
		(node) =>
			node.type === 'ImportDeclaration' &&
			typeof node.source.value === 'string' &&
			node.source.value.startsWith(glaze),
	)
	for (const node of glazeImports)
		for (const specifier of node.specifiers)
			if (specifier.type === 'ImportSpecifier')
				bindings.set(specifier.local.name, {
					module: node.source.value,
					imported: specifier.imported.name ?? specifier.imported.value,
				})
	const references = new Map() // local -> [{ start, type, namespace }]
	let stylexNamespace = null
	let stylexProps = null
	for (const node of program.body)
		if (
			node.type === 'ImportDeclaration' &&
			node.source.value === '@stylexjs/stylex'
		)
			for (const specifier of node.specifiers) {
				if (
					specifier.type === 'ImportNamespaceSpecifier' ||
					specifier.type === 'ImportDefaultSpecifier'
				)
					stylexNamespace = specifier.local.name
				else if (
					(specifier.imported.name ?? specifier.imported.value) === 'props'
				)
					stylexProps = specifier.local.name
			}
	const rawSpreads = []
	walk(program, (node, parent, key, ancestors) => {
		if (
			(node.type === 'Identifier' || node.type === 'JSXIdentifier') &&
			bindings.has(node.name) &&
			isReference(node, parent, key)
		) {
			if (!references.has(node.name)) references.set(node.name, [])
			references.get(node.name).push({
				start: node.start,
				type: inType(ancestors),
				namespace:
					(parent?.type === 'JSXMemberExpression' ||
						parent?.type === 'MemberExpression' ||
						parent?.type === 'TSQualifiedName') &&
					key === (parent.type === 'TSQualifiedName' ? 'left' : 'object'),
			})
		}
		// `{...stylex.props(…)}` on JSX: Solid writes `className` as a plain
		// attribute, so the class never applies.
		if (node.type === 'JSXSpreadAttribute') {
			const call = node.argument
			const callee = call?.type === 'CallExpression' ? call.callee : null
			if (
				(callee?.type === 'MemberExpression' &&
					callee.object.type === 'Identifier' &&
					callee.object.name === stylexNamespace &&
					!callee.computed &&
					callee.property.name === 'props') ||
				(callee?.type === 'Identifier' && callee.name === stylexProps)
			)
				rawSpreads.push(call)
		}
	})
	const consumed = new Set() // reference starts rewritten away by the JSX pass
	const consumedRanges = [] // spans whose references the JSX pass dropped
	const added = new Map() // module -> Set(name), imports the JSX pass needs

	for (const call of rawSpreads) {
		edit(call.start, call.start, 'toSolid(')
		edit(call.end, call.end, ')')
		if (!added.has(`${glaze}stylex/compose`))
			added.set(`${glaze}stylex/compose`, new Set())
		added.get(`${glaze}stylex/compose`).add('toSolid')
	}

	const deferred = [] // replacements built from their inner edited text
	jsxPass({
		program,
		code,
		bindings,
		namespaces: rules.namespaces,
		edit: (start, end, text, rank = 1) => edit(start, end, text, rank),
		replace: (start, end, build) => deferred.push({ start, end, build }),
		note: noteAt,
		addImport: (module, name) => {
			if (!added.has(module)) added.set(module, new Set())
			added.get(module).add(name)
		},
		consumed: (nameNode) => nameNode && consumed.add(nameNode.start),
		consumedRange: (start, end) => consumedRanges.push([start, end]),
	})
	/** References left after the JSX pass: { value, type, namespace } counts. */
	const left = (local) => {
		const list = (references.get(local) ?? []).filter(
			(r) =>
				!consumed.has(r.start) &&
				!consumedRanges.some(
					([start, end]) => r.start >= start && r.start < end,
				),
		)
		return {
			total: list.length,
			value: list.filter((r) => !r.type).length,
			namespace: list.filter((r) => r.namespace).length,
			any: (references.get(local) ?? []).length,
		}
	}

	const printSpecifier = (specifier) => {
		const type = specifier.importKind === 'type' ? 'type ' : ''
		return specifier.local === specifier.imported
			? `${type}${specifier.imported}`
			: `${type}${specifier.imported} as ${specifier.local}`
	}

	let lastGlazeImport = null
	const reportDynamic = (source, node) => {
		const from = source.value
		const rule = rules.modules.get(from)
		const pattern = rules.patterns.find((p) => from.startsWith(p.prefix))
		if (rule?.to)
			edit(
				source.start,
				source.end,
				`${code[source.start]}${rule.to}${code[source.start]}`,
			)
		else if (rule?.note || pattern)
			note(node, `${from}: ${rule?.note ?? pattern.note}`)
		else if (!/\.css$/.test(from) && moduleExports(from) === undefined)
			note(node, notPublic(from))
	}
	walk(program, (node) => {
		if (
			node.type === 'ImportExpression' &&
			node.source.type === 'Literal' &&
			typeof node.source.value === 'string' &&
			node.source.value.startsWith(glaze)
		)
			reportDynamic(node.source, node)
	})

	for (const node of program.body) {
		const source = node.source
		if (
			!source ||
			typeof source.value !== 'string' ||
			!source.value.startsWith(glaze)
		)
			continue
		const from = source.value
		const quote = code[source.start]
		const literal = (module) => `${quote}${module}${quote}`
		const pattern = rules.patterns.find((p) => from.startsWith(p.prefix))
		const rule = rules.modules.get(from)
		const motion = /^@celados\/glaze\/motion\/(.+)$/.exec(from)?.[1]
		const moduleTo = rule?.to

		if (node.type !== 'ImportDeclaration') {
			// `export … from`: the module moves; symbols are the type checker's.
			if (moduleTo)
				edits.push({
					start: source.start,
					end: source.end,
					text: literal(moduleTo),
					rank: 0,
				})
			else if (rule?.note || pattern)
				note(node, `${from}: ${rule?.note ?? pattern.note}`)
			else if (moduleExports(from) === undefined) note(node, notPublic(from))
			continue
		}
		lastGlazeImport = node
		if (pattern && !rule) note(node, `${from}: ${pattern.note}`)
		if (rule?.note) note(node, `${from}: ${rule.note}`)
		if (
			motion &&
			!rule &&
			rules.motionModules &&
			!rules.motionModules.has(motion)
		)
			note(
				node,
				`${from} is no longer exported; the public motion modules are ${[...rules.motionModules].join(', ')}`,
			)

		const named = node.specifiers.filter((s) => s.type === 'ImportSpecifier')
		const other = node.specifiers.filter((s) => s.type !== 'ImportSpecifier')
		const groups = new Map() // target module -> specifiers
		const add = (module, specifier) => {
			if (!groups.has(module)) groups.set(module, [])
			groups.get(module).push(specifier)
		}
		let dropped = 0
		const claims = new Set([moduleTo ?? from]) // modules the JSX pass may add to here
		for (const specifier of named) {
			const imported = specifier.imported.name ?? specifier.imported.value
			const local = specifier.local.name
			const symbol = rule?.symbols.get(imported)
			const refs = left(local)
			// Every reference rewritten away (an Ark namespace into flat parts, a
			// part into another): the import goes.
			const members = rules.namespaces.get(from)?.get(imported)
			for (const [, member] of members ?? [])
				if (member.to) claims.add(member.to)
			if (refs.any > 0 && refs.total === 0) {
				dropped++
				continue
			}
			if (members && refs.namespace > 0) {
				note(
					specifier,
					`${imported}.* (${from}): the Ark namespace is flat parts now (${[
						...members,
					]
						.filter(([, r]) => r.name)
						.map(([m, r]) => `${m} → ${r.name}`)
						.join(', ')}); rewrite what is left by hand`,
				)
				add(from, {
					imported,
					local,
					importKind: specifier.importKind === 'type' ? 'type' : 'value',
				})
				continue
			}
			if (symbol?.jsx) {
				if (refs.any === 0) {
					dropped++
					continue
				}
				const typeOnly = refs.value === 0
				const names = moduleExports(moduleTo ?? from)
				if (!(typeOnly && names?.get(imported) === 'type'))
					note(specifier, `${imported} (${from}): ${symbol.note}`)
				add(moduleTo ?? from, {
					imported,
					local,
					importKind: typeOnly
						? 'type'
						: specifier.importKind === 'type'
							? 'type'
							: 'value',
				})
				continue
			}
			let target = symbol?.to ?? moduleTo ?? from
			let name = symbol?.to ? (symbol.as ?? imported) : imported
			if (symbol?.note) note(specifier, `${imported} (${from}): ${symbol.note}`)
			const rename = rules.renames.get(name)
			if (
				rename &&
				(!rename.module || rename.module === target || rename.module === from)
			) {
				if (rename.to) name = rename.to
				else note(specifier, `${imported}: ${rename.note}`)
			}
			if (rules.callNotes.has(name) || rules.optionKeys.has(name))
				calls.set(local, name)
			let newLocal = local
			if (name !== imported && local === imported) {
				newLocal = name
				renameLocal.set(local, name)
			}
			const kind =
				specifier.importKind === 'type' || node.importKind === 'type'
					? 'type'
					: 'value'
			add(target, {
				imported: name,
				local: newLocal,
				importKind: specifier.importKind === 'type' ? 'type' : 'value',
			})
			// The new module must export the name: the check before the type checker.
			const checkKind = (names, module) => {
				// A value import of a name that is only a type there now (0.33's
				// `Toaster` component beside the beta's `Toaster` type).
				if (
					kind === 'value' &&
					names?.get(name) === 'type' &&
					left(local).value > 0
				)
					note(
						specifier,
						`${name} is only a type in ${module} now: the value (a component or function) is gone`,
					)
			}
			if (target !== from || name !== imported) {
				const names = moduleExports(target)
				if (names === undefined && !symbol?.note && !rule?.note)
					note(specifier, notPublic(target))
				else if (names && !names.has(name) && !symbol?.note)
					note(specifier, `${name} is not exported by ${target}`)
				else checkKind(names, target)
			} else if (!rule?.note && !pattern && !symbol) {
				const names = moduleExports(from)
				if (names === undefined) note(specifier, notPublic(from))
				else if (names && !names.has(name))
					note(
						specifier,
						`${name} is not exported by ${from}${/RootProvider$|^use[A-Z]/.test(name) ? ': a UI SDK root takes a `controller` (`create<Name>Controller()`)' : ''}`,
					)
				else checkKind(names, from)
			}
		}
		// Names the JSX pass needs from a module this declaration imports.
		let merged = false
		for (const [module, specifiers] of groups) {
			const extra = added.get(module)
			if (!extra) continue
			for (const name of extra)
				if (
					!specifiers.some((s) => s.local === name && s.importKind !== 'type')
				)
					specifiers.push({ imported: name, local: name, importKind: 'value' })
			added.delete(module)
			merged = true
		}
		// The parts an Ark namespace (or a renamed part) became, imported here.
		for (const module of claims) {
			const names = added.get(module)
			if (!names || groups.has(module)) continue
			groups.set(
				module,
				[...names].map((name) => ({
					imported: name,
					local: name,
					importKind: 'value',
				})),
			)
			added.delete(module)
			merged = true
		}
		if (!named.length) {
			if (moduleTo)
				edits.push({
					start: source.start,
					end: source.end,
					text: literal(moduleTo),
					rank: 0,
				})
			else if (
				!rule &&
				!pattern &&
				!/\.css$/.test(from) &&
				moduleExports(from) === undefined
			)
				note(node, notPublic(from))
			continue
		}
		const unchanged =
			!dropped &&
			!merged &&
			groups.size === 1 &&
			groups.has(from) &&
			groups.get(from).length === named.length &&
			groups
				.get(from)
				.every(
					(s, i) =>
						s.imported ===
							(named[i].imported.name ?? named[i].imported.value) &&
						s.local === named[i].local.name &&
						s.importKind ===
							(named[i].importKind === 'type' ? 'type' : 'value'),
				)
		if (unchanged) continue
		// Reprint the declaration: one import per target module, in table order.
		const typeOnly = node.importKind === 'type' ? 'type ' : ''
		const semicolon = code.slice(node.start, node.end).trimEnd().endsWith(';')
			? ';'
			: ''
		const head = other.length
			? other
					.map((s) =>
						s.type === 'ImportDefaultSpecifier'
							? s.local.name
							: `* as ${s.local.name}`,
					)
					.join(', ')
			: ''
		const printed = []
		let first = true
		for (const [module, specifiers] of groups) {
			const list = specifiers.map(printSpecifier).join(', ')
			const parts = [
				first && head ? head : '',
				list ? `{ ${list} }` : '',
			].filter(Boolean)
			printed.push(
				`import ${typeOnly}${parts.join(', ')} from ${literal(module)}${semicolon}`,
			)
			first = false
		}
		if (head && !groups.size)
			printed.push(
				`import ${typeOnly}${head} from ${literal(moduleTo ?? from)}${semicolon}`,
			)
		if (printed.length)
			edits.push({
				start: node.start,
				end: node.end,
				text: printed.join('\n'),
				rank: 0,
			})
		else {
			// The whole declaration goes, with its line.
			const end = code[node.end] === '\n' ? node.end + 1 : node.end
			edits.push({ start: node.start, end, text: '', rank: 0 })
		}
	}
	// New modules the JSX pass needs, after the last Glaze import.
	if (added.size) {
		const anchor =
			lastGlazeImport ??
			program.body.findLast((n) => n.type === 'ImportDeclaration')
		const quote = anchor ? code[anchor.source.start] : "'"
		const semicolon =
			anchor && code.slice(anchor.start, anchor.end).trimEnd().endsWith(';')
				? ';'
				: ''
		const lines = [...added].map(
			([module, names]) =>
				`import { ${[...names].join(', ')} } from ${quote}${module}${quote}${semicolon}`,
		)
		const at = anchor ? anchor.end : 0
		edits.push({
			start: at,
			end: at,
			text: anchor ? `\n${lines.join('\n')}` : `${lines.join('\n')}\n`,
			rank: 0,
		})
	}

	// References to renamed imports, option keys, calls to report.
	walk(program, (node, parent, key) => {
		if (
			(node.type === 'Identifier' || node.type === 'JSXIdentifier') &&
			renameLocal.has(node.name)
		) {
			if (!isReference(node, parent, key)) return
			if (parent?.type === 'Property' && parent.shorthand && key === 'value')
				return
			if (parent?.type === 'Property' && parent.shorthand && key === 'key')
				edit(
					node.start,
					node.end,
					`${node.name}: ${renameLocal.get(node.name)}`,
				)
			else edit(node.start, node.end, renameLocal.get(node.name))
		}
		if (node.type !== 'CallExpression' || node.callee.type !== 'Identifier')
			return
		const name = calls.get(node.callee.name)
		if (!name) return
		const keys = rules.optionKeys.get(name)
		let renamed = false
		if (keys)
			for (const argument of node.arguments)
				if (argument.type === 'ObjectExpression')
					for (const property of argument.properties) {
						if (property.type !== 'Property' || property.computed) continue
						const old = property.key.name ?? property.key.value
						if (!keys.has(old)) continue
						renamed = true
						edit(
							property.key.start,
							property.key.end,
							property.shorthand ? `${keys.get(old)}: ${old}` : keys.get(old),
						)
					}
		const message = rules.callNotes.get(name)
		if (message)
			note(
				node,
				`${renamed ? 'options renamed; check the values. ' : ''}${message}`,
			)
	})

	return {
		code: apply(code, edits, deferred),
		notes: [...new Set(notes)].sort((a, b) => parseInt(a) - parseInt(b)),
	}
}

/**
 * Applies text edits by position. An edit inside a larger one is dropped (the
 * larger one says what the span becomes), except under a deferred replacement,
 * which is built from its span with the inner edits applied. Of two edits of
 * the same span, the higher rank wins (the JSX pass over the import pass);
 * insertions at one point keep their order.
 */
function apply(code, edits, deferred = []) {
	const sliceWith = (start, end, list) => {
		const inner = list
			.filter((e) => e.start >= start && e.end <= end)
			.sort((a, b) => a.start - b.start || b.end - a.end)
		let out = ''
		let at = start
		for (const e of inner) {
			if (e.start < at) continue
			out += code.slice(at, e.start) + e.text
			at = e.end
		}
		return out + code.slice(at, end)
	}
	let list = edits.map((e, order) => ({ ...e, order }))
	for (const replacement of deferred) {
		const inside = (e) =>
			e.start >= replacement.start &&
			e.end <= replacement.end &&
			!(
				e.start === e.end &&
				(e.start === replacement.start || e.start === replacement.end)
			)
		const own = list.filter(inside)
		const text = replacement.build((node) =>
			sliceWith(node.start, node.end, own),
		)
		list = list.filter((e) => !inside(e))
		list.push({
			start: replacement.start,
			end: replacement.end,
			text,
			rank: 2,
			order: list.length,
		})
	}
	// Outer first, then by rank; drop what an accepted edit covers.
	list.sort(
		(a, b) =>
			a.start - b.start ||
			b.end - a.end ||
			b.rank - a.rank ||
			a.order - b.order,
	)
	const accepted = []
	for (const e of list) {
		const insertion = e.start === e.end
		const last = accepted.findLast((a) => a.start !== a.end)
		if (last && !insertion && e.start < last.end) continue // inside or overlapping
		if (last && insertion && e.start > last.start && e.start < last.end)
			continue
		if (
			!insertion &&
			accepted.some((a) => a.start === e.start && a.end === e.end)
		)
			continue
		accepted.push(e)
	}
	let output = ''
	let at = 0
	const insertion = (e) => (e.start === e.end ? 0 : 1)
	accepted.sort(
		(a, b) =>
			a.start - b.start || insertion(a) - insertion(b) || a.order - b.order,
	)
	for (const e of accepted) {
		if (e.start < at) continue
		output += code.slice(at, e.start) + e.text
		at = e.end
	}
	return output + code.slice(at)
}
// ---------------------------------------------------------------------------
// The command.

function files(target) {
	if (statSync(target).isFile()) return [target]
	return readdirSync(target, { withFileTypes: true }).flatMap((entry) => {
		if (entry.name === 'node_modules' || entry.name.startsWith('.')) return []
		const file = path.join(target, entry.name)
		return entry.isDirectory()
			? files(file)
			: sourcePattern.test(entry.name)
				? [file]
				: []
	})
}

if (
	process.argv[1] &&
	path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)
) {
	const write = process.argv.includes('--write')
	const targets = process.argv.slice(2).filter((arg) => !arg.startsWith('--'))
	if (!targets.length) {
		console.error(
			'usage: node scripts/codemod-next.mjs [--write] <file or directory>...',
		)
		process.exit(2)
	}
	const rules = loadRules()
	let changed = 0
	let noted = 0
	for (const file of targets.flatMap(files)) {
		const code = readFileSync(file, 'utf8')
		// Glaze imports, raw `stylex.props` spreads, toast actions.
		if (!/@celados\/glaze\/|stylex\.props|action:|cancel:/.test(code)) continue
		const result = transform(code, file, rules)
		if (result.code !== code) {
			changed++
			if (write) writeFileSync(file, result.code)
			else console.log(`would rewrite ${file}`)
		}
		for (const line of result.notes) console.log(`${file}:${line}`)
		noted += result.notes.length
	}
	console.log(
		`${write ? 'Rewrote' : 'Would rewrite'} ${changed} files; ${noted} notes for a human. Then run the app's type checker.`,
	)
}
