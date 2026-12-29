// Reads UI SDK's DOM out of the docs it ships
// (node_modules/@ui-sdk/solid/docs/components/<name>.md), so the DOM contract
// never hand-copies an upstream attribute: per component, every part's
// `data-slot` and state attributes (the "Data Attributes" section) and the CSS
// variables it writes (the part subsections of "Styling"). Parts the page says
// have no state attributes are listed with no slot, since the page names none.
//
// Used by scripts/generate-dom-contract.mjs, which checks the result in as
// docs/ui-sdk-migration/ui-sdk-dom.json: an upstream bump shows up as its diff.
import { readdirSync, readFileSync } from 'node:fs'
import path from 'node:path'

export const docsDir = 'node_modules/@ui-sdk/solid/docs/components'

/** `## Heading` → its lines, then `### Sub` → its lines, in order. */
function sections(text) {
	const result = new Map()
	let h2 = null
	let h3 = null
	for (const line of text.split('\n')) {
		const two = /^## (.+)$/.exec(line)
		const three = /^### (.+)$/.exec(line)
		if (two) {
			h2 = { lines: [], subs: new Map() }
			result.set(two[1].trim(), h2)
			h3 = null
		} else if (three && h2) {
			h3 = []
			h2.subs.set(three[1].trim(), h3)
		} else if (h3) h3.push(line)
		else if (h2) h2.lines.push(line)
	}
	return result
}

const item = /^- `([^`]+)`(?: \(([^)]*)\))?: (.*)$/
const values = (list) =>
	list ? [...list.matchAll(/`([^`]+)`/g)].map((match) => match[1]) : null

/** One component page → `{ parts: { Part: { slot, attributes, variables } } }`. */
export function extractPage(text) {
	const page = sections(text)
	const parts = {}
	const part = (name) =>
		(parts[name] ??= { slot: null, attributes: {}, variables: {} })
	const attributes = page.get('Data Attributes')
	for (const [name, lines] of attributes?.subs ?? []) {
		const entry = part(name)
		for (const line of lines) {
			const slot = /^`\[data-slot="([^"]+)"\]`$/.exec(line.trim())
			if (slot) entry.slot = slot[1]
			const match = item.exec(line)
			if (match && match[1].startsWith('data-'))
				entry.attributes[match[1]] = {
					values: values(match[2]),
					description: match[3].trim(),
				}
		}
	}
	for (const line of attributes?.lines ?? []) {
		const stateless = /^(.+) (?:has|have) no state attributes\.$/.exec(
			line.trim(),
		)
		if (stateless)
			for (const name of values(stateless[1])) part(name).stateless = true
	}
	// A page with one part and no Data Attributes section names its slot in a
	// sentence under Styling ("It has a `data-slot` of `label`."); the part is
	// the API Reference's first entry, and it has no state attributes.
	if (!attributes) {
		const [name] = page.get('API Reference')?.subs.keys() ?? []
		for (const line of page.get('Styling')?.lines ?? []) {
			const slot = /\bhas a `data-slot` of `([^`]+)`/.exec(line)
			if (slot && name) {
				part(name).slot = slot[1]
				part(name).stateless = true
			}
		}
	}
	for (const [name, lines] of page.get('Styling')?.subs ?? [])
		for (const line of lines) {
			const match = item.exec(line)
			if (match && match[1].startsWith('--'))
				part(name).variables[match[1]] = match[3].trim()
		}
	return { parts }
}

/** Every component page under `root`'s UI SDK docs, keyed by page name. */
export function extractAll(root = process.cwd()) {
	const directory = path.join(root, docsDir)
	// The upstream version, also under the Celados repack (`celados.upstream`).
	const installed = JSON.parse(
		readFileSync(
			path.join(root, 'node_modules/@ui-sdk/solid/package.json'),
			'utf8',
		),
	)
	const version =
		installed.celados?.upstream.split('@').pop() ?? installed.version
	const components = {}
	for (const file of readdirSync(directory).sort()) {
		if (!file.endsWith('.md')) continue
		const { parts } = extractPage(
			readFileSync(path.join(directory, file), 'utf8'),
		)
		if (Object.keys(parts).length)
			components[file.slice(0, -'.md'.length)] = {
				docs: `components/${file}`,
				parts,
			}
	}
	return { version, components }
}
