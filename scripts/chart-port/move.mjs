// Moves a module inside src/ and rewrites every relative import of it (and its own relative
// imports) across src/, patterns/, stories/ and tests/.
//
//   bun scripts/chart-port/move.mjs <from> <to>      paths relative to the worktree, with extension
import {
	existsSync,
	mkdirSync,
	readdirSync,
	readFileSync,
	renameSync,
	statSync,
	writeFileSync,
} from 'node:fs'
import path from 'node:path'

import { worktreeRoot } from '../worktree.mjs'

const [from, to] = process.argv
	.slice(2)
	.map((p) => path.resolve(worktreeRoot, p))
if (!from || !to || !existsSync(from)) {
	console.error('usage: bun scripts/chart-port/move.mjs <from> <to>')
	process.exit(2)
}
if (existsSync(to)) {
	console.error(`target exists: ${to}`)
	process.exit(1)
}

const IMPORT =
	/((?:import|export)\s[^'"]*?from\s+|import\(\s*)(['"])(\.{1,2}\/[^'"]*)\2/g
const strip = (p) => p.replace(/\.(tsx?|mjs|js)$/, '')
const rel = (fromFile, target) => {
	let r = strip(path.relative(path.dirname(fromFile), target))
	if (!r.startsWith('.')) r = `./${r}`
	return r
}
const resolves = (file, spec, target) => {
	const base = path.resolve(path.dirname(file), spec)
	return [base, `${base}.ts`, `${base}.tsx`].includes(target)
}

function* files(dir) {
	for (const name of readdirSync(dir)) {
		const p = path.join(dir, name)
		if (statSync(p).isDirectory()) yield* files(p)
		else if (/\.(tsx?|mjs)$/.test(name)) yield p
	}
}

// The moved file's own imports, resolved from its old place.
let own = readFileSync(from, 'utf8').replace(IMPORT, (m, head, q, spec) => {
	const target = path.resolve(path.dirname(from), spec)
	return `${head}${q}${rel(to, target)}${q}`
})
mkdirSync(path.dirname(to), { recursive: true })
writeFileSync(to, own)
renameSync(from, `${from}.moved`)
let changed = 0
for (const root of ['src', 'patterns', 'stories', 'tests']) {
	const dir = path.join(worktreeRoot, root)
	if (!existsSync(dir)) continue
	for (const file of files(dir)) {
		const src = readFileSync(file, 'utf8')
		const out = src.replace(IMPORT, (m, head, q, spec) =>
			resolves(file, spec, from) ? `${head}${q}${rel(file, to)}${q}` : m,
		)
		if (out !== src) {
			writeFileSync(file, out)
			changed++
		}
	}
}
// Remove the old file last (it was renamed aside so the scan does not see it).
await import('node:fs').then(({ rmSync }) => rmSync(`${from}.moved`))
own = null
console.log(
	`moved ${path.relative(worktreeRoot, from)} -> ${path.relative(worktreeRoot, to)}; ${changed} importers updated`,
)
