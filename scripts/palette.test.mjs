// `glaze palette` (src/palette, docs/color-regions.md "Any color"): the port of
// Radix's custom-palette generator reproduces the tool's own output, the
// module it writes has a stock brand module's shape with proven ground pairs,
// and the CLI writes it.
import assert from 'node:assert/strict'
import { execFileSync, spawnSync } from 'node:child_process'
import { mkdtempSync, readdirSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { test } from 'node:test'

import { contrast, groundBounds } from '../src/palette/ground.js'
import { palette } from '../src/palette/palette.js'
import { generateRadixColors } from '../src/palette/radix.js'

const read = (file) => readFileSync(file, 'utf8')

/** The `key: 'value'` pairs of one `createTheme` export. */
function theme(source, name) {
	const start = source.indexOf(`${name} = stylex.createTheme`)
	assert.notEqual(start, -1, `missing ${name}`)
	const body = source.slice(start, source.indexOf('\n})', start))
	return Object.fromEntries(
		[...body.matchAll(/^\t(\w+): '([^']*)',$/gm)].map((m) => [m[1], m[2]]),
	)
}

const pick = (value, mode) => {
	const pair = /^light-dark\(([^,]+), ([^)]+)\)$/.exec(value)
	return (pair ? pair[mode === 'light' ? 1 : 2] : value).toLowerCase()
}

// Scales copied from Radix's custom color tool (radix-ui.com/colors/custom)
// into this repository: celados.com's #2B45F5 / #6F83FF and the Storybook
// custom preset's #C026D3, both against #FAFAFA / #171717.
const fixtures = [
	{
		label: 'celados',
		file: 'stories/foundations/celados-tokens.stylex.ts',
		themes: { light: 'celadosScale', dark: 'celadosScale' },
		accent: { light: '#2B45F5', dark: '#6F83FF' },
	},
	{
		label: 'fuchsia',
		file: '.storybook/custom-theme.stylex.ts',
		themes: { light: 'customScaleLight', dark: 'customScaleDark' },
		accent: { light: '#C026D3', dark: '#C026D3' },
	},
]

test("the port reproduces Radix's custom tool", () => {
	for (const { label, file, themes, accent } of fixtures)
		for (const mode of ['light', 'dark']) {
			const expected = theme(read(file), themes[mode])
			const got = generateRadixColors({
				appearance: mode,
				accent: accent[mode],
				gray: '#8B8D98',
				background: mode === 'light' ? '#FAFAFA' : '#171717',
			})
			for (let n = 1; n <= 12; n++) {
				assert.equal(
					got.accentScale[n - 1],
					pick(expected[`step${n}`], mode),
					`${label}/${mode} step${n}`,
				)
				assert.equal(
					got.accentScaleAlpha[n - 1],
					pick(expected[`alpha${n}`], mode),
					`${label}/${mode} alpha${n}`,
				)
			}
			assert.equal(got.accentContrast, pick(expected.contrast, mode))
		}
})

test('a palette module is a stock brand module with proven ground pairs', () => {
	const stock = read('src/styles/brands/blue.stylex.ts')
	const result = palette({ name: 'ember', accent: '#FF5A1F', gray: '#8B8D98' })
	for (const name of ['scaleLight', 'scaleDark', 'scaleSystem'])
		assert.deepEqual(
			Object.keys(theme(result.brand, name)).sort(),
			Object.keys(theme(stock, name)).sort(),
			name,
		)
	for (const bundle of ['light', 'dark', 'system'])
		assert.match(
			result.brand,
			new RegExp(
				`^export const ${bundle} = \\[scale\\w+, brandRoles, \\.\\.\\.pageRoles\\] as const$`,
				'm',
			),
		)
	for (const mode of ['light', 'dark']) {
		const scale = result[mode].brandScale
		for (const [key, bound] of Object.entries(groundBounds)) {
			// A pair of the scale (`primaryOnSolid` is a proof over two of them).
			if (!(key in scale)) continue
			const ground = key.includes('Tint') ? scale.tint : scale.solid
			assert.ok(contrast(scale[key], ground) >= bound, `${mode} ${key}`)
		}
		assert.match(scale.solidShade, /^#(000000|ffffff)$/)
	}
	// The gray module: whole grayScale themes under grayRoles bundles.
	const grayKeys = Object.keys(theme(result.gray, 'scaleLight')).sort()
	assert.equal(grayKeys.length, 26)
	assert.match(
		result.gray,
		/^export const system = \[\.\.\.grayRoles\.system, scaleSystem\]$/m,
	)
	assert.equal(palette({ name: 'ember', accent: '#FF5A1F' }).gray, undefined)
})

test('the CLI writes the modules and refuses bad input', () => {
	const out = mkdtempSync(path.join(tmpdir(), 'glaze-palette-'))
	try {
		const stdout = execFileSync(
			'node',
			[
				'src/palette/cli.js',
				'palette',
				'ember',
				'#FF5A1F',
				'--gray',
				'#8B8D98',
				'--out',
				out,
			],
			{ encoding: 'utf8' },
		)
		assert.match(stdout, /ember\.stylex\.ts/)
		assert.equal(
			read(path.join(out, 'ember.stylex.ts')),
			palette({ name: 'ember', accent: '#FF5A1F', gray: '#8B8D98' }).brand,
		)
		assert.match(read(path.join(out, 'ember-gray.stylex.ts')), /grayRoles/)
		for (const args of [
			['palette', 'Ember', '#FF5A1F'],
			['palette', 'ember', 'orange'],
			// Translucent: no contrast of its own (it measured 21:1 as if opaque).
			['palette', 'transparent', '#00000000'],
			['palette', 'ember', '#FF5A1F80'],
			['palette', 'ember', '#FF5A1F', '--background', '#FAFAFA00'],
			['palette', 'ember', 'FF5A1F'],
			['palette', 'ember'],
			['paint', 'ember', '#FF5A1F'],
		]) {
			const run = spawnSync('node', [
				'src/palette/cli.js',
				...args,
				'--out',
				out,
			])
			assert.equal(run.status, 1, args.join(' '))
		}
		assert.deepEqual(readdirSync(out).sort(), [
			'ember-gray.stylex.ts',
			'ember.stylex.ts',
		])
	} finally {
		rmSync(out, { recursive: true, force: true })
	}
})
