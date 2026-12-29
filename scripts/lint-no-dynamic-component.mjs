// `<Dynamic>` is deprecated in @solidjs/web 2.0 in favor of `dynamic()`
//. Hoist `const Icon = dynamic(() => props.icon ?? Fallback)`
// once per component instance and render `<Icon />`.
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
const violations = []
for (const file of files(path.resolve('src'))) {
	const lines = readFileSync(file, 'utf8').split('\n')
	lines.forEach((line, index) => {
		if (
			/<Dynamic[\s/>]/.test(line) ||
			/import\s*\{[^}]*\bDynamic\b[^}]*\}\s*from\s*['"]@solidjs\/web['"]/.test(
				line,
			)
		)
			violations.push(
				`${path.relative(process.cwd(), file)}:${index + 1}: use dynamic() instead of the deprecated <Dynamic>`,
			)
	})
}
if (violations.length) {
	console.error(violations.join('\n'))
	process.exitCode = 1
} else {
	console.log('No deprecated <Dynamic>: clean')
}
