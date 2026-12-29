// Stories show components, not test plumbing (stories/AGENTS.md). In story
// source, outside diagnostic probes (`*-probe.tsx`):
// - a value a test reads goes through `Readout` (stories/fluid/input-story.tsx):
//   no `data-readout` written by hand, no `<output data-testid>`;
// - a demo control is a Glaze component: no bare `<input type="checkbox">` or
//   `type="radio"` (use Checkbox, Radio, Switch).
// A story that demonstrates the native element itself puts
// `// story-lint-allow: <reason>` on the line before.
import { readdirSync, readFileSync } from 'node:fs'
import path from 'node:path'

const files = (directory) =>
	readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
		const file = path.join(directory, entry.name)
		if (entry.isDirectory()) return files(file)
		return /\.tsx$/.test(entry.name) && !/-probe\.tsx$/.test(entry.name)
			? [file]
			: []
	})

const readoutHome = path.resolve('stories/fluid/input-story.tsx')
const rules = [
	{
		test: /\bdata-readout\b/,
		skip: (file) => file === readoutHome,
		message:
			'test state goes through <Readout name> (hidden) or <Readout name label> (a receipt)',
	},
	{
		test: /<output\b[^>]*\bdata-testid=/,
		message: 'test state goes through <Readout>, not <output data-testid>',
	},
	{
		test: /<input\b[^>]*\btype="(checkbox|radio)"/,
		message:
			'a demo control is a Glaze Checkbox / Radio / Switch, not a bare input',
	},
]

const violations = []
for (const file of files(path.resolve('stories'))) {
	const lines = readFileSync(file, 'utf8').split('\n')
	lines.forEach((line, index) => {
		if (/story-lint-allow:/.test(lines[index - 1] ?? '')) return
		for (const rule of rules)
			if (rule.test.test(line) && !rule.skip?.(file))
				violations.push(
					`${path.relative(process.cwd(), file)}:${index + 1}: ${rule.message}`,
				)
	})
}
if (violations.length) {
	console.error(violations.join('\n'))
	process.exitCode = 1
} else {
	console.log('Story plumbing: clean')
}
