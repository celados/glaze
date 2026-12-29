// A component reads `props.children` once per render. Each read of a JSX
// children getter builds the elements again: on the server every build takes
// hydration ids, while the client memoizes, so
// `typeof props.children === 'function' ? props.children(state) : props.children`
// shifts every key after it and the subtree never hydrates (NavigationMenu's
// panel, tests/ssr/hydration). Read it into a local first:
// `const children = props.children`, then branch on `children`.
import { readdirSync, readFileSync } from 'node:fs'
import path from 'node:path'

const files = (directory) =>
	readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
		const file = path.join(directory, entry.name)
		return entry.isDirectory()
			? files(file)
			: /\.tsx?$/.test(entry.name)
				? [file]
				: []
	})
const twice =
	/typeof\s+(\w+)\.children\s*===\s*['"]function['"]\s*\?\s*\1\.children\b/g
const violations = []
for (const file of ['src', 'patterns'].flatMap((root) =>
	files(path.resolve(root)),
)) {
	const source = readFileSync(file, 'utf8')
	for (const match of source.matchAll(twice)) {
		const line = source.slice(0, match.index).split('\n').length
		violations.push(
			`${path.relative(process.cwd(), file)}:${line}: read ${match[1]}.children once into a local; a second read builds the JSX again and shifts hydration ids`,
		)
	}
}
if (violations.length) {
	console.error(violations.join('\n'))
	process.exitCode = 1
} else {
	console.log('props.children read once: clean')
}
