// The one parser the migration's gates read source with
// (scripts/lint-sdk-boundary.mjs, lint-dom-contract.mjs,
// generate-sdk-props-check.mjs): oxc-parser, the parser
// behind the repo's linter (`vp lint` is oxlint). Never a regex over source:
// comments and strings that look like code must not count, and every way a
// module reaches another must.
import { readdirSync, readFileSync, existsSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { parseSync } from 'oxc-parser'

/** TypeScript and JavaScript sources the gates read, declaration files included. */
export const sourcePattern = /\.(tsx?|mts|cts|m?js|cjs)$/

/** Stylesheets: no imports to parse, but selectors the DOM gate reads. */
export const stylesheetPattern = /\.css$/

/**
 * Every file under `directory` (relative to `root`) matching `pattern` (the
 * sources by default), sorted; skips node_modules.
 */
export function walk(root, directory, pattern = sourcePattern) {
	const absolute = path.join(root, directory)
	if (!existsSync(absolute)) return []
	return readdirSync(absolute, { withFileTypes: true })
		.flatMap((entry) => {
			if (entry.name === 'node_modules') return []
			const file = path.join(directory, entry.name)
			return entry.isDirectory()
				? walk(root, file, pattern)
				: pattern.test(entry.name)
					? [file.split(path.sep).join('/')]
					: []
		})
		.sort()
}

/**
 * Parses a file; a syntax error throws, so a gate never passes a file it could
 * not read.
 */
export function parse(file, source) {
	const result = parseSync(file, source, {
		sourceType: 'module',
		lang: /\.d\.[mc]?ts$/.test(file)
			? 'dts'
			: /\.tsx$/.test(file)
				? 'tsx'
				: /\.[mc]?ts$/.test(file)
					? 'ts'
					: 'jsx',
	})
	const fatal = result.errors.filter((error) => error.severity === 'Error')
	if (fatal.length)
		throw new Error(
			`${file}: cannot parse: ${fatal.map((error) => error.message).join('; ')}`,
		)
	return result
}

/** Depth-first walk over an ESTree node, calling `visit(node, parent)` on each. */
export function visit(node, fn, parent = null) {
	if (!node || typeof node !== 'object') return
	if (Array.isArray(node)) {
		for (const child of node) visit(child, fn, parent)
		return
	}
	if (typeof node.type === 'string') fn(node, parent)
	for (const key in node) {
		if (key === 'parent' || key === 'start' || key === 'end' || key === 'range')
			continue
		const value = node[key]
		if (value && typeof value === 'object') visit(value, fn, node)
	}
}

const line = (source, offset) => source.slice(0, offset).split('\n').length

const literal = (node) =>
	node?.type === 'Literal' && typeof node.value === 'string'
		? node.value
		: node?.type === 'TemplateLiteral' && node.expressions.length === 0
			? node.quasis[0].value.cooked
			: undefined

/**
 * Every module a file reaches, as written: static `import` (values and `import
 * type`), `export … from` (named, `*`, `export type`), dynamic `import()`,
 * `require()`, `import x = require()` and `import('…')` types. A computed
 * specifier is not a module name and is skipped.
 */
export function collectImports(file, source) {
	const { program } = parse(file, source)
	const found = []
	const add = (node, specifierNode, kind, typeOnly = false) => {
		const specifier = literal(specifierNode)
		if (specifier !== undefined)
			found.push({ specifier, kind, typeOnly, line: line(source, node.start) })
	}
	visit(program, (node) => {
		switch (node.type) {
			case 'ImportDeclaration':
				add(
					node,
					node.source,
					'import',
					node.importKind === 'type' ||
						(node.specifiers.length > 0 &&
							node.specifiers.every((s) => s.importKind === 'type')),
				)
				break
			case 'ExportAllDeclaration':
				add(node, node.source, 'export', node.exportKind === 'type')
				break
			case 'ExportNamedDeclaration':
				if (node.source)
					add(node, node.source, 'export', node.exportKind === 'type')
				break
			case 'ImportExpression':
				add(node, node.source, 'dynamic')
				break
			case 'CallExpression':
				if (
					node.callee.type === 'Identifier' &&
					node.callee.name === 'require' &&
					node.arguments.length === 1
				)
					add(node, node.arguments[0], 'require')
				break
			case 'TSExternalModuleReference':
				add(node, node.expression, 'require')
				break
			case 'TSImportType':
				add(
					node,
					node.source ?? node.argument?.literal ?? node.argument,
					'type',
					true,
				)
				break
		}
	})
	return found
}

/** Reads and collects in one step. */
export const importsOf = (root, file) =>
	collectImports(file, readFileSync(path.join(root, file), 'utf8'))

/**
 * Parses JSON with comments and trailing commas (tsconfig) through the same
 * parser: the text is a JavaScript expression of literals.
 */
export function parseJsonc(file, text) {
	const { program } = parse(`${file}.ts`, `(${text})`)
	const value = (node) => {
		switch (node.type) {
			case 'ParenthesizedExpression':
				return value(node.expression)
			case 'ObjectExpression':
				return Object.fromEntries(
					node.properties.map((p) => [
						p.key.type === 'Identifier' ? p.key.name : p.key.value,
						value(p.value),
					]),
				)
			case 'ArrayExpression':
				return node.elements.map(value)
			case 'Literal':
				return node.value
			case 'UnaryExpression':
				return -value(node.argument)
			default:
				throw new Error(`${file}: not JSON: ${node.type}`)
		}
	}
	return value(program.body[0].expression)
}

/** True when the module at `url` is the entry point (`node x.mjs`, `bun x.mjs`). */
export const isMain = (url) =>
	!!process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(url)

/**
 * The names a module exports (`export function A`, `export const { b }`,
 * `export { c as d }`, `export type E`, `export * as ns`, `default`). An
 * `export * from` re-export cannot be resolved without reading the target, so
 * `star` is true when the module has one and the list is then a lower bound.
 */
export function collectExports(file, source) {
	const { program } = parse(file, source)
	const names = new Set()
	let star = false
	const bind = (pattern) => {
		if (!pattern) return
		switch (pattern.type) {
			case 'Identifier':
				names.add(pattern.name)
				break
			case 'ObjectPattern':
				for (const property of pattern.properties)
					bind(
						property.type === 'RestElement'
							? property.argument
							: property.value,
					)
				break
			case 'ArrayPattern':
				for (const element of pattern.elements)
					bind(element?.type === 'RestElement' ? element.argument : element)
				break
			case 'AssignmentPattern':
				bind(pattern.left)
				break
		}
	}
	const nameOf = (node) => node?.name ?? node?.value
	for (const node of program.body) {
		if (node.type === 'ExportDefaultDeclaration') names.add('default')
		else if (node.type === 'ExportAllDeclaration') {
			if (node.exported) names.add(nameOf(node.exported))
			else star = true
		} else if (node.type === 'ExportNamedDeclaration') {
			const declaration = node.declaration
			if (declaration?.type === 'VariableDeclaration')
				for (const declarator of declaration.declarations) bind(declarator.id)
			else if (declaration?.id) names.add(nameOf(declaration.id))
			for (const specifier of node.specifiers ?? [])
				names.add(nameOf(specifier.exported))
		}
	}
	return { names, star }
}
