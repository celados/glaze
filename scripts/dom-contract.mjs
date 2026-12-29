// The DOM contract as data (docs/ui-sdk-migration/plan.md §5.2): what Glaze's
// styles, motion and tests may select on. Checked-in files make it:
//   docs/ui-sdk-migration/ui-sdk-dom.json   UI SDK's parts, slots, state
//       attributes and CSS variables, extracted from its shipped docs
//       (scripts/ui-sdk-dom.mjs); generated, never edited.
//   docs/ui-sdk-migration/dom-contract/<module>.json  Glaze's side, one file
//       per rebuilt component, hand-written (dom-contract.schema.json): the UI
//       SDK page it builds on and the parts it uses, what it observed that the
//       docs omit, the elements and attributes Glaze itself renders, the files
//       it owns beyond its conventional ones, and the components it composes.
//   docs/ui-sdk-migration/dom-shared.json  `markers`, attributes stories and
//       tests set to find an element (`data-testid`, …), which are not public
//       DOM contract; `harness`, the shared test harness's files.
// docs/ui-sdk-migration/dom-contract.md is rendered from them
// (scripts/generate-dom-contract.mjs).
//
// Vocabulary is per component, not global: a rebuilt file may
// select only on `data-slot`, the vocabulary of the components that own it
// (`ownedPaths` plus `files`) and of the components those compose, and,
// outside src/ (tests, stories), the test markers: the library never styles a
// marker. A file no rebuilt component owns gets the markers alone (nothing in
// src/), so an attribute one component introduced never lets another, not yet
// rebuilt, file pass. A harness file (the conformance runner) serves every
// component and gets the vocabulary of all of them.
//
// `domUses` reads a source file with the parser (scripts/source-ast.mjs), so
// a comment never counts; a `.css` file is read as text, comments blanked. It
// sees an attribute in a selector string (`[data-x]`, `[data-slot="x"]`, with
// any operator: a `data-slot` selector must match a listed slot), an
// attribute read (`getAttribute`, `hasAttribute`, `toHaveAttribute`,
// `dataset.x`), and a CSS variable read (`var(--x)`,
// `getPropertyValue('--x')`). `offContract` keeps the uses a vocabulary does
// not list. A selector assembled at runtime from pieces is not seen (out of
// scope: that is dodging the lint, not using the contract).
import Ajv from 'ajv'
import { existsSync, readFileSync } from 'node:fs'
import path from 'node:path'

import {
	domContractDir,
	domContractSchemaFile,
	readEntries,
} from './migration-data.mjs'
import { parse, stylesheetPattern, visit } from './source-ast.mjs'

export const upstreamFile = 'docs/ui-sdk-migration/ui-sdk-dom.json'
export const sharedFile = 'docs/ui-sdk-migration/dom-shared.json'

/** Where files are held to the contract. */
export const domRoots = ['src/styles', 'src/motion', 'src/components', 'tests']
/**
 * Chart layers and their hydration specs use TanStack Charts and chart-kit
 * DOM, which the chart oracle (docs/charts/port-plan.md) verifies. The Zag ban
 * also applies to these files.
 */
const chartContractFile = (file) =>
	file.startsWith('src/motion/chart/') ||
	file === 'src/styles/chart.stylex.ts' ||
	/^src\/components\/[\w-]+-chart\.tsx$/.test(file) ||
	/^tests\/ssr\/hydration\/components\/[\w-]+-chart\.spec\.ts$/.test(file)
export const inDomRoots = (file) =>
	!chartContractFile(file) &&
	domRoots.some((root) => file === root || file.startsWith(`${root}/`))

/**
 * The files a component owns by convention (docs/ui-sdk-migration/
 * conventions.md §1); its dom-contract file lists any others in `files`.
 */
export const ownedPaths = (name) => [
	`src/components/${name}.tsx`,
	`src/styles/${name}.stylex.ts`,
	`src/motion/fluid/${name}.ts`,
	`tests/storybook/${name}.spec.ts`,
	`tests/storybook/pending-values/${name}.spec.ts`,
	`tests/conformance/${name}.contract.ts`,
	`tests/ssr/hydration/components/${name}.tsx`,
	`tests/ssr/hydration/components/${name}.spec.ts`,
	`tests/ssr/components/${name}.test.tsx`,
]

/**
 * Zag's popup variables (its positioner and layer stack). UI SDK documents its
 * own; these are the old layer's and are never in the contract.
 */
export const zagVariables = [
	'--reference-width',
	'--reference-height',
	'--available-width',
	'--available-height',
	'--x',
	'--y',
	'--z-index',
	'--transform-origin',
	'--arrow-size',
	'--arrow-size-half',
	'--arrow-background',
	'--arrow-offset',
	'--layer-index',
	'--nested-layer-count',
]

/** Zag's DOM vocabulary: never in a rebuilt file. */
export const zagAttributes = ['data-state', 'data-scope', 'data-part']

const readJson = (root, file) =>
	JSON.parse(readFileSync(path.join(root, file), 'utf8'))

const vocabulary = () => ({
	attributes: new Set(),
	slots: new Set(),
	variables: new Set(),
})
const take = (into, part) => {
	if (part.slot) into.slots.add(part.slot)
	for (const name of Object.keys(part.attributes ?? {}))
		into.attributes.add(name)
	for (const name of Object.keys(part.variables ?? {})) into.variables.add(name)
}

/**
 * The contract under `root`: `components` (name → entry), `markers`, `problems`
 * (schema, unknown pages, parts or composed components), `popupVariables`
 * (every variable UI SDK documents for any component, and Zag's: the names
 * whose reads are checked), and `vocabularyOf(file)`, what that file may select
 * on.
 */
export function loadContract(root = process.cwd()) {
	const upstream = existsSync(path.join(root, upstreamFile))
		? readJson(root, upstreamFile)
		: { components: {} }
	const shared = existsSync(path.join(root, sharedFile))
		? readJson(root, sharedFile)
		: {}
	const markers = shared.markers ?? {}
	const harness = new Set(shared.harness ?? [])
	const problems = []
	const { entries, problems: unread } = readEntries(root, domContractDir)
	problems.push(...unread)
	const schemaPath = path.join(root, domContractSchemaFile)
	const validate = existsSync(schemaPath)
		? new Ajv({ allErrors: true, strict: true }).compile(
				readJson(root, domContractSchemaFile),
			)
		: undefined
	const components = {}
	const own = new Map()
	for (const [name, file, data] of entries) {
		if (validate && !validate(data)) {
			for (const error of validate.errors)
				problems.push(
					`${file}${error.instancePath || ''}: ${error.message}${error.params?.additionalProperty ? ` (${error.params.additionalProperty})` : ''}`,
				)
			continue
		}
		const { $schema, ...entry } = data
		components[name] = entry
		const words = vocabulary()
		// A component on a primitive of Glaze's own has no UI SDK parts: its
		// observed and Glaze rows are its whole vocabulary.
		const partCount = Object.keys(entry.parts).length
		if (entry.uiSdk === null) {
			if (partCount)
				problems.push(
					`${file}: lists UI SDK parts but builds on no UI SDK page (uiSdk is null)`,
				)
			for (const part of [...(entry.observed ?? []), ...(entry.glaze ?? [])])
				take(words, part)
			own.set(name, words)
			continue
		}
		if (!partCount)
			problems.push(
				`${file}: builds on UI SDK page ${entry.uiSdk.page} but lists none of its parts`,
			)
		const page = upstream.components[entry.uiSdk.page]
		if (!page) {
			problems.push(
				`${file}: builds on UI SDK page ${entry.uiSdk.page}, which ${upstreamFile} does not have`,
			)
			continue
		}
		for (const part of Object.keys(entry.parts ?? {})) {
			if (!page.parts[part]) {
				problems.push(
					`${file}: ${part} is not a part of UI SDK's ${entry.uiSdk.page} page`,
				)
				continue
			}
			take(words, page.parts[part])
		}
		for (const part of [...(entry.observed ?? []), ...(entry.glaze ?? [])])
			take(words, part)
		own.set(name, words)
	}
	for (const [name, entry] of Object.entries(components))
		for (const other of entry.composes ?? [])
			if (!components[other])
				problems.push(
					`${domContractDir}/${name}.json: composes ${other}, which has no file in ${domContractDir}`,
				)

	const popupVariables = new Set(zagVariables)
	for (const page of Object.values(upstream.components))
		for (const part of Object.values(page.parts))
			for (const name of Object.keys(part.variables)) popupVariables.add(name)

	/** Components owning each file: by convention, and by `files`. */
	const owners = new Map()
	const claim = (file, name) =>
		owners.set(file, [...(owners.get(file) ?? []), name])
	for (const [name, entry] of Object.entries(components)) {
		for (const file of new Set([
			...ownedPaths(name),
			entry.styled,
			...(entry.files ?? []),
		]))
			claim(file, name)
		for (const file of entry.files ?? [])
			if (!existsSync(path.join(root, file)))
				problems.push(
					`${domContractDir}/${name}.json: files lists ${file}, which does not exist`,
				)
	}
	const ownersOf = (file) =>
		harness.has(file) ? Object.keys(components) : (owners.get(file) ?? [])

	const cache = new Map()
	/**
	 * What `file` may select on: `data-slot`, its owners' words, and outside src/
	 * (tests, stories) the test markers, which the library never styles.
	 */
	const vocabularyOf = (file) => {
		const names = ownersOf(file)
		const key = `${file.startsWith('src/')}:${names.join(',')}`
		if (cache.has(key)) return cache.get(key)
		const words = vocabulary()
		words.attributes.add('data-slot')
		if (!file.startsWith('src/'))
			for (const name of Object.keys(markers)) words.attributes.add(name)
		const seen = new Set()
		const add = (name) => {
			if (seen.has(name) || !own.has(name)) return
			seen.add(name)
			const from = own.get(name)
			for (const kind of ['attributes', 'slots', 'variables'])
				for (const value of from[kind]) words[kind].add(value)
			for (const other of components[name].composes ?? []) add(other)
		}
		for (const name of names) add(name)
		const result = { ...words, owners: names, popupVariables }
		cache.set(key, result)
		return result
	}
	return {
		upstream,
		markers,
		components,
		problems,
		popupVariables,
		ownersOf,
		vocabularyOf,
	}
}

const selectorAttribute =
	/\[\s*(data-[a-z0-9-]+)\s*(?:([~|^$*]?=)\s*(?:"([^"]*)"|'([^']*)'|([^\s\]]*)))?\s*(?:[is]\s*)?\]/g
const variableRead = /var\(\s*(--[\w-]+)/g
const reads = new Set(['getAttribute', 'hasAttribute', 'toHaveAttribute'])
const kebab = (camel) => camel.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`)

/** The selectors, variable reads and Zag names in one piece of text. */
function textUses(text, line, uses) {
	for (const match of text.matchAll(selectorAttribute)) {
		const [, name, operator, ...value] = match
		// Zag's names are reported once, as Zag's, below.
		if (!zagAttributes.includes(name))
			uses.push({ kind: 'attribute', name, line })
		const slot = value.find((v) => v !== undefined)
		if (name === 'data-slot' && operator && slot !== undefined)
			uses.push({ kind: 'slot', name: slot, operator, line })
	}
	for (const match of text.matchAll(variableRead))
		uses.push({ kind: 'variable', name: match[1], line })
	for (const name of zagAttributes)
		if (new RegExp(`${name}\\b`).test(text))
			uses.push({ kind: 'zag', name, line })
}

/**
 * A stylesheet's uses, line by line; comments are blanked first (newlines
 * kept), so they never count.
 */
function stylesheetUses(source) {
	const uses = []
	const code = source.replace(/\/\*[\s\S]*?\*\//g, (comment) =>
		comment.replace(/[^\n]/g, ' '),
	)
	code.split('\n').forEach((text, index) => textUses(text, index + 1, uses))
	return uses
}

/**
 * Every DOM name a file uses: `{ kind: 'attribute' | 'slot' | 'variable' |
 * 'zag', name, operator?, line }`. A `.css` file is read as text.
 */
export function domUses(file, source) {
	if (stylesheetPattern.test(file)) return stylesheetUses(source)
	const { program } = parse(file, source)
	const uses = []
	const lineOf = (node) => source.slice(0, node.start).split('\n').length
	const strings = (node, text) => textUses(text, lineOf(node), uses)
	visit(program, (node) => {
		if (node.type === 'Literal' && typeof node.value === 'string')
			strings(node, node.value)
		else if (node.type === 'TemplateElement')
			strings(node, node.value.cooked ?? node.value.raw)
		else if (node.type === 'JSXAttribute') {
			const name =
				node.name.type === 'JSXIdentifier' ? node.name.name : undefined
			if (zagAttributes.includes(name))
				uses.push({ kind: 'zag', name, line: lineOf(node) })
		} else if (node.type === 'CallExpression') {
			const callee = node.callee
			const method =
				callee.type === 'MemberExpression' && !callee.computed
					? callee.property.name
					: undefined
			const first = node.arguments[0]
			const name =
				first?.type === 'Literal' && typeof first.value === 'string'
					? first.value
					: undefined
			if (name && reads.has(method) && name.startsWith('data-'))
				uses.push({ kind: 'attribute', name, line: lineOf(node) })
			if (name && method === 'getPropertyValue' && name.startsWith('--'))
				uses.push({ kind: 'variable', name, line: lineOf(node) })
		} else if (
			node.type === 'MemberExpression' &&
			!node.computed &&
			node.object.type === 'MemberExpression' &&
			!node.object.computed &&
			node.object.property.name === 'dataset'
		) {
			const name = `data-${kebab(node.property.name)}`
			uses.push({
				kind: zagAttributes.includes(name) ? 'zag' : 'attribute',
				name,
				line: lineOf(node),
			})
		}
	})
	return uses
}

/**
 * CSS attribute-selector operators, as `(slot, value) => matches`: a
 * `data-slot` selector is on the contract when it matches a listed slot.
 */
const slotMatchers = {
	'=': (slot, value) => slot === value,
	'^=': (slot, value) => value !== '' && slot.startsWith(value),
	'$=': (slot, value) => value !== '' && slot.endsWith(value),
	'*=': (slot, value) => value !== '' && slot.includes(value),
	'~=': (slot, value) => slot.split(/\s+/).includes(value),
	'|=': (slot, value) => slot === value || slot.startsWith(`${value}-`),
}

/**
 * The uses `vocabulary` (from `loadContract().vocabularyOf(file)`) does not
 * allow, each with the reason.
 */
export function offContract(uses, contract) {
	const whose = contract.owners?.length
		? `the DOM contract of ${contract.owners.join(', ')} (the components owning this file)`
		: 'the test markers alone (no rebuilt component owns this file; none in src/)'
	const problems = []
	for (const use of uses) {
		if (use.kind === 'zag')
			problems.push({
				...use,
				reason: `names ${use.name}, Zag's DOM vocabulary, which UI SDK does not render`,
			})
		else if (use.kind === 'attribute' && !contract.attributes.has(use.name))
			problems.push({
				...use,
				reason: `selects on ${use.name}, which ${whose} does not list`,
			})
		else if (use.kind === 'slot') {
			const matches = slotMatchers[use.operator]
			const known = [...contract.slots].some((slot) => matches(slot, use.name))
			if (!known)
				problems.push({
					...use,
					reason: `selects on data-slot ${use.operator} "${use.name}", a part ${whose} does not list`,
				})
		} else if (
			use.kind === 'variable' &&
			contract.popupVariables.has(use.name) &&
			!contract.variables.has(use.name)
		)
			problems.push({
				...use,
				reason: `reads the popup variable ${use.name}, which ${whose} does not list`,
			})
	}
	return problems
}
