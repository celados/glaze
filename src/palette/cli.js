#!/usr/bin/env node
// `glaze`: Glaze's command line. One command for now:
//
//   glaze palette <name> <accent> [--gray <hex>] [--background <hex>]
//                 [--dark-background <hex>] [--out <dir>]
//
// writes <out>/<name>.stylex.ts, a brand module shaped like a stock one
// (docs/color-regions.md "Any color"), and with --gray also
// <out>/<name>-gray.stylex.ts. It fails, writing nothing, when the color
// cannot carry a readable ground (src/palette/ground.js).
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { parseArgs } from 'node:util'

import { GroundError, parseHex } from './ground.js'
import { defaultBackgrounds, palette } from './palette.js'

const usage = `Usage: glaze palette <name> <accent> [options]

Writes <name>.stylex.ts: a brand module like @celados/glaze/tokens/brands/<id>.stylex
(light, dark and system bundles; the brandScale with proven ground pairs).

Options:
  --gray <hex>             also write <name>-gray.stylex.ts, a gray bundle over grayScale
  --background <hex>       the light page background (default ${defaultBackgrounds.light})
  --dark-background <hex>  the dark page background (default ${defaultBackgrounds.dark})
  --out <dir>              where to write (default: the current directory)
  -h, --help               show this help
  -v, --version            print the version`

function fail(message) {
	process.stderr.write(`glaze: ${message}\n`)
	process.exit(1)
}

// A full opaque color, `#rrggbb` (or its `#rgb` shorthand): a translucent
// accent or page has no contrast of its own to prove.
const hex = (value, flag) => {
	if (!/^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i.test(value))
		fail(`${flag} is not an opaque hex color (#rrggbb): ${value}`)
	parseHex(value)
	return value
}

let parsed
try {
	parsed = parseArgs({
		allowPositionals: true,
		options: {
			gray: { type: 'string' },
			background: { type: 'string' },
			'dark-background': { type: 'string' },
			out: { type: 'string' },
			help: { type: 'boolean', short: 'h' },
			version: { type: 'boolean', short: 'v' },
		},
	})
} catch (error) {
	fail(`${error.message}\n\n${usage}`)
}
const { values, positionals } = parsed

if (values.version) {
	const pkg = JSON.parse(
		readFileSync(new URL('../../package.json', import.meta.url), 'utf8'),
	)
	process.stdout.write(`${pkg.version}\n`)
	process.exit(0)
}
const [command, name, accent] = positionals
if (values.help || !command) {
	process.stdout.write(`${usage}\n`)
	process.exit(values.help ? 0 : 1)
}
if (command !== 'palette') fail(`unknown command: ${command}\n\n${usage}`)
if (!name || !/^[a-z][a-z0-9-]*$/.test(name))
	fail('<name> is a lowercase id (letters, digits, dashes), e.g. ember')
if (!accent) fail(`missing <accent>\n\n${usage}`)

let result
try {
	result = palette({
		name,
		accent: hex(accent, '<accent>'),
		gray: values.gray && hex(values.gray, '--gray'),
		background: hex(
			values.background ?? defaultBackgrounds.light,
			'--background',
		),
		darkBackground: hex(
			values['dark-background'] ?? defaultBackgrounds.dark,
			'--dark-background',
		),
	})
} catch (error) {
	if (error instanceof GroundError)
		fail(`${accent} cannot carry a readable ground: ${error.message}`)
	throw error
}

const out = path.resolve(values.out ?? '.')
mkdirSync(out, { recursive: true })
const written = [[`${name}.stylex.ts`, result.brand]]
if (result.gray) written.push([`${name}-gray.stylex.ts`, result.gray])
for (const [file, source] of written) {
	writeFileSync(path.join(out, file), source)
	process.stdout.write(`wrote ${path.join(out, file)}\n`)
}
const { light, dark } = result
process.stdout.write(
	`solid ${light.brandScale.solid} / ${dark.brandScale.solid}, ink ${light.brandScale.onSolid} / ${dark.brandScale.onSolid}\n`,
)
