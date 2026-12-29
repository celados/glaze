// Mechanical first pass of a ported React file toward Solid 2 (docs/charts/solid-translation.md).
// It rewrites only what has one meaning in both models and marks the rest:
//   useRef(x)             -> { current: x }                     (a component body runs once)
//   useCallback(fn, deps) -> fn
//   useMemo(fn, [])       -> fn()                               (static deps only)
//   useEffect / useLayoutEffect(fn, deps)
//                         -> onSettled(fn)   when every dep is a ref, a setter or a stable callback
//                         -> left in place with `// PORT: reactive deps [...]` otherwise
//   RefObject<T> / MutableRefObject<T> -> { current: T } types
// What it leaves (useState, useMemo with deps, useSyncExternalStore, JSX, context, effects with
// reactive deps) is the judgment part of the translation.
//
//   bun scripts/chart-port/react-to-solid.mjs <file...> [--stable name,name]
// --stable lists identifiers that are stable for the component's life (props read once, refs).
import { readFileSync, writeFileSync } from 'node:fs'
import { parseArgs } from 'node:util'

const { values, positionals } = parseArgs({
	allowPositionals: true,
	options: { stable: { type: 'string', default: '' } },
})
const extraStable = new Set(values.stable.split(',').filter(Boolean))

/** Index just past the `)` closing the `(` at `open`, skipping strings, templates and comments. */
function closeParen(src, open) {
	let depth = 0
	for (let i = open; i < src.length; i++) {
		const c = src[i]
		if (c === '"' || c === "'" || c === '`') {
			for (i++; i < src.length && src[i] !== c; i++) if (src[i] === '\\') i++
			continue
		}
		if (c === '/' && src[i + 1] === '/') {
			while (i < src.length && src[i] !== '\n') i++
			continue
		}
		if (c === '/' && src[i + 1] === '*') {
			i = src.indexOf('*/', i + 2) + 1
			continue
		}
		if (c === '(' || c === '[' || c === '{') depth++
		else if (c === ')' || c === ']' || c === '}') {
			depth--
			if (depth === 0) return i + 1
		}
	}
	return -1
}

/** Splits the argument list of a call at top-level commas. */
function args(inner) {
	const out = []
	let depth = 0
	let start = 0
	for (let i = 0; i < inner.length; i++) {
		const c = inner[i]
		if (c === '"' || c === "'" || c === '`') {
			for (i++; i < inner.length && inner[i] !== c; i++)
				if (inner[i] === '\\') i++
			continue
		}
		if (c === '/' && inner[i + 1] === '/') {
			while (i < inner.length && inner[i] !== '\n') i++
			continue
		}
		if (c === '/' && inner[i + 1] === '*') {
			i = inner.indexOf('*/', i + 2) + 1
			continue
		}
		if ('([{'.includes(c)) depth++
		else if (')]}'.includes(c)) depth--
		else if (c === ',' && depth === 0) {
			out.push(inner.slice(start, i))
			start = i + 1
		}
	}
	out.push(inner.slice(start))
	return out.map((a) => a.trim()).filter((a) => a !== '')
}

function rewriteCalls(src, name, fn) {
	let out = ''
	let i = 0
	const re = new RegExp(`\\b${name}(?:<[^>()]*>)?\\(`, 'g')
	for (;;) {
		re.lastIndex = i
		const m = re.exec(src)
		if (!m) break
		const open = m.index + m[0].length - 1
		const close = closeParen(src, open)
		if (close < 0) break
		const generic = /<([^>()]*)>/.exec(m[0])?.[1]
		out +=
			src.slice(i, m.index) +
			fn(
				args(src.slice(open + 1, close - 1)),
				generic,
				src.slice(m.index, close),
			)
		i = close
	}
	return out + src.slice(i)
}

for (const file of positionals) {
	let src = readFileSync(file, 'utf8')
	// Names that hold refs or setters in this file.
	const stable = new Set(extraStable)
	for (const m of src.matchAll(/const (\w+) = useRef\b/g)) stable.add(m[1])
	for (const m of src.matchAll(/const \[\w+, (set\w+)\] = useState\b/g))
		stable.add(m[1])
	for (const m of src.matchAll(/const (\w+) = useCallback\(/g)) stable.add(m[1])
	for (const m of src.matchAll(/(\w+): (?:RefObject|MutableRefObject)</g))
		stable.add(m[1])
	const isStable = (dep) =>
		stable.has(dep) || /Ref$/.test(dep) || /^ref$/i.test(dep)

	src = rewriteCalls(src, 'useRef', (a, generic) => {
		const init = a[0] ?? 'undefined'
		return generic
			? `({ current: ${init} } as { current: ${generic} })`
			: `{ current: ${init} }`
	})
	src = rewriteCalls(src, 'useCallback', (a) => a[0])
	src = rewriteCalls(src, 'useMemo', (a, _g, whole) =>
		a[1] === '[]' ? `(${a[0]})()` : whole,
	)
	let effects = 0
	for (const hook of ['useEffect', 'useLayoutEffect']) {
		src = rewriteCalls(src, hook, (a, _g, whole) => {
			const deps = (a[1] ?? '')
				.replace(/^\[|\]$/g, '')
				.split(',')
				.map((d) => d.trim())
				.filter(Boolean)
			const reactive = deps.filter((d) => !isStable(d))
			if (a[1] !== undefined && reactive.length === 0) {
				effects++
				return `onSettled(${a[0]})`
			}
			if (whole.startsWith('/* PORT')) return whole
			return `/* PORT: reactive deps [${reactive.join(', ')}] */ ${whole}`
		})
	}
	src = src
		.replace(/\bMutableRefObject<([^>]+)>/g, '{ current: $1 }')
		.replace(/\bRefObject<([^>]+)>/g, '{ readonly current: $1 }')
	const remaining = [
		'useState',
		'useMemo',
		'useSyncExternalStore',
		'useEffect',
		'useLayoutEffect',
		'useContext',
		'createContext',
	].filter((h) => new RegExp(`\\b${h}\\(`).test(src))
	src = src.replace(/^import (?:type )?\{[^}]*\} from "react";\n/gm, (line) => {
		const keep = remaining.filter((h) => line.includes(h))
		return keep.length
			? `import { ${keep.join(', ')} } from "react"; // PORT: translate\n`
			: ''
	})
	if (effects > 0 && !/import \{[^}]*onSettled/.test(src)) {
		src = src.replace(
			/(\n\/\/ PORT: React -> Solid 2 translation pending[^\n]*\n)/,
			`$1import { onSettled } from "solid-js";\n`,
		)
	}
	writeFileSync(file, src)
	console.log(
		`${file}: ${effects} effect(s) -> onSettled; left: ${remaining.join(', ') || 'nothing'}`,
	)
}
