// `stylex.props()` returns React's `{ className, style }`; spread on a Solid
// element, `className` is written as a plain attribute and the class never
// applies. Spread `toSolid(stylex.props(...))` (`@celados/glaze/stylex/compose`)
// or a style function instead.
import { readdirSync, readFileSync } from 'node:fs'
import path from 'node:path'

const roots = ['src', 'stories', 'patterns', 'tests', 'examples']
const files = (directory) => {
	let entries
	try {
		entries = readdirSync(directory, { withFileTypes: true })
	} catch {
		return []
	}
	return entries.flatMap((entry) => {
		const file = path.join(directory, entry.name)
		if (entry.isDirectory())
			return entry.name === 'node_modules' ? [] : files(file)
		return /\.tsx$/.test(entry.name) ? [file] : []
	})
}
const violations = []
for (const file of roots.flatMap((root) => files(path.resolve(root)))) {
	readFileSync(file, 'utf8')
		.split('\n')
		.forEach((line, index) => {
			if (/\{\s*\.\.\.\s*stylex\.props\(/.test(line))
				violations.push(
					`${path.relative(process.cwd(), file)}:${index + 1}: spread toSolid(stylex.props(...)), not stylex.props(...)`,
				)
		})
}
if (violations.length) {
	console.error(violations.join('\n'))
	process.exitCode = 1
} else {
	console.log('No raw stylex.props spread: clean')
}
