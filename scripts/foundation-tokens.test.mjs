// The `motion` StyleX defaults and the TS spring constants describe the same
// tiers twice (StyleX cannot import TS values). Keep them in lockstep, and keep
// every light/dark and size theme complete.
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { readFileSync, readdirSync } from 'node:fs'
import { test } from 'node:test'

const read = (file) => readFileSync(file, 'utf8')
const tokens = read('src/styles/tokens.stylex.ts')
// The hand-written stock themes, one module per group (themes.stylex.ts is
// FF's neutral modes and default brand).
const themes = [
	'themes',
	'elevation',
	'brand-roles',
	'shapes',
	'sizes',
	'scaling',
]
	.map((name) => read(`src/styles/${name}.stylex.ts`))
	.join('\n')
const springs = read('src/motion/fluid/springs.ts')
const generated = (dir) =>
	readdirSync(dir)
		.sort()
		.map((file) => read(`${dir}/${file}`))
const brandModules = generated('src/styles/brands')
const grayModules = generated('src/styles/grays')
const systemThemes = [
	read('src/styles/system-themes.stylex.ts'),
	read('src/styles/system-shadows.stylex.ts'),
].join('\n')

const group = (source, name) => {
	const start = source.indexOf(`${name} = stylex.`)
	assert.notEqual(start, -1, `missing ${name}`)
	const body = source.slice(
		source.indexOf('{', start),
		source.indexOf('\n})', start),
	)
	return Object.fromEntries(
		[
			...body.matchAll(
				/^\t(\w+):\s*\n?\s*(?:['"`]([^'"`]*)['"`]|px\(([\d.]+)\))/gm,
			),
		].map((m) => [m[1], m[2] ?? `px(${m[3]})`]),
	)
}

test('motion defaults equal the spring constants', () => {
	const motion = group(tokens, 'motion')
	for (const tier of ['fast', 'moderate', 'slow']) {
		const block = springs.slice(springs.indexOf(`${tier}: {`))
		const [, duration] = /duration: ([\d.]+)/.exec(block)
		const [, bounce] = /bounce: ([\d.]+)/.exec(block)
		const [, exit] = /exit: \{ duration: ([\d.]+)/.exec(block)
		assert.equal(motion[tier], `${duration} ${bounce}`, tier)
		assert.equal(motion[`${tier}Exit`], exit, `${tier}Exit`)
	}
})

test('every theme restates its whole variable group', () => {
	const pairs = [
		['palette', ['lightPalette', 'darkPalette']],
		['surfaces', ['lightSurfaces', 'darkSurfaces']],
		['shadows', ['lightShadows', 'darkShadows']],
		[
			'shape',
			['rounded', 'pill', 'sharp', 'shapeNone', 'shapeSmall', 'shapeLarge'],
		],
		['size', ['defaultSize', 'compact']],
	]
	for (const [vars, names] of pairs) {
		const keys = Object.keys(group(tokens, vars)).sort()
		for (const name of names) {
			const start = themes.indexOf(`${name} = stylex.createTheme`)
			assert.notEqual(start, -1, name)
			const body = themes.slice(start, themes.indexOf('\n})', start))
			const themed = [...body.matchAll(/^\t(\w+):/gm)].map((m) => m[1]).sort()
			assert.deepEqual(themed, keys, name)
		}
	}
	// Defaults are the light / rounded / default-size themes.
	for (const [vars, name] of [
		['palette', 'lightPalette'],
		['shape', 'rounded'],
		['size', 'defaultSize'],
	]) {
		assert.deepEqual(group(themes, name), group(tokens, vars), name)
	}
})

test('scaling restates the space and type ladders and has the five Radix levels', () => {
	for (const [vars, name] of [
		['spacing', 'rescaleSpacing'],
		['typography', 'rescaleTypography'],
	])
		assert.deepEqual(group(themes, name), group(tokens, vars), name)
	const levels = [
		...themes.matchAll(
			/^export const scale(\d+) = stylex\.createTheme\(scaling, \{ unit: '([\d.]+)px' \}\)/gm,
		),
	]
	assert.deepEqual(
		levels.map((m) => [Number(m[1]), Number(m[2])]),
		[
			[90, 0.9],
			[95, 0.95],
			[100, 1],
			[105, 1.05],
			[110, 1.1],
		],
	)
	assert.equal(group(tokens, 'scaling').unit, '1px')
})

test('every length that scales is written against the unit', () => {
	// A bare px literal in these groups would not follow `scaling`.
	for (const name of ['spacing', 'shape', 'size']) {
		for (const [key, value] of Object.entries(group(tokens, name))) {
			// `shape.round` is a capsule, not a scaled length.
			if (name === 'shape' && key === 'round') continue
			assert.doesNotMatch(value, /\b[1-9][\d.]*px\b/, `${name}.${key}`)
		}
	}
})

test('radius levels scale every rounded role (Radix multipliers)', () => {
	const rounded = group(themes, 'rounded')
	// Lengths are `px(<n>)` (scaled) or a literal `0px`.
	const px = (value) =>
		Number(
			/^(?:px\(([\d.]+)\)|([\d.]+)px)$/.exec(value)?.slice(1).find(Boolean) ??
				NaN,
		)
	// Focus rings sit 2px outside their item instead of scaling.
	const rings = { focusRing: 'item', menuFocusRing: 'menuItem' }
	for (const [name, factor] of [
		['shapeNone', 0],
		['shapeSmall', 0.75],
		['shapeLarge', 1.5],
	]) {
		const level = group(themes, name)
		for (const [role, value] of Object.entries(rounded)) {
			// The capsule role sits outside the ladder.
			if (role === 'round') continue
			const scaled = rings[role]
				? px(rounded[rings[role]]) * factor
				: px(value) * factor
			const expected = rings[role] && scaled > 0 ? scaled + 2 : scaled
			assert.equal(px(level[role]), expected, `${name}.${role}`)
		}
	}
})

test('every brand theme restates the brand palette group', () => {
	const keys = Object.keys(group(tokens, 'brandPalette')).sort()
	const names = [
		...themes.matchAll(
			/(?:export )?const (brand\w+) = stylex\.createTheme\(brandPalette,/g,
		),
	].map((m) => m[1])
	assert.deepEqual(names, ['brandDefaultPalette', 'brandRoles'])
	// FF's brand is a bundle that carries the page's roles, as every brand
	// module's bundles do: applied under another brand, `brand` maps onto it.
	assert.match(
		themes,
		/^export const brandDefault = \[brandDefaultPalette, \.\.\.pageRoles\]$/m,
	)
	for (const name of names) {
		const start = themes.indexOf(`${name} = stylex.createTheme`)
		const body = themes.slice(start, themes.indexOf('\n})', start))
		const themed = [...body.matchAll(/^\t(\w+):/gm)].map((m) => m[1]).sort()
		assert.deepEqual(themed, keys, name)
	}
})

test('colors and brand are mappings: identity on the page palettes', () => {
	const source = read('src/styles/page-roles.stylex.ts')
	for (const [roles, values, theme] of [
		['colors', 'palette', 'pageColors'],
		['brand', 'brandPalette', 'pageBrand'],
	]) {
		const keys = Object.keys(group(tokens, values)).sort()
		// The role group's defaults are the palette, key for key.
		const start = tokens.indexOf(`export const ${roles} = stylex.defineVars`)
		const defaults = tokens.slice(start, tokens.indexOf('\n})', start))
		const mapped = [...defaults.matchAll(/^\t(\w+): (\w+)\.(\w+),$/gm)]
		assert.deepEqual(mapped.map((m) => m[1]).sort(), keys, `${roles} defaults`)
		// Region-only roles (a ground sets them) are unset on the page.
		const regionOnly = [...defaults.matchAll(/^\t(\w+): '(\w+)',$/gm)]
		assert.deepEqual(
			regionOnly.map((m) => `${m[1]}: ${m[2]}`),
			roles === 'brand'
				? [
						'mark: initial',
						'markForeground: initial',
						'primaryActive: initial',
						'controlOff: initial',
						'controlOffHover: initial',
						'controlOffBorder: initial',
						'controlOffForeground: initial',
					]
				: [],
		)
		for (const m of mapped) assert.deepEqual([m[2], m[3]], [values, m[1]])
		const body = source.slice(
			source.indexOf(`${theme} = stylex.createTheme(${roles},`),
		)
		const pairs = [
			...body
				.slice(0, body.indexOf('\n})'))
				.matchAll(/^\t(\w+): (\w+)\.(\w+),$/gm),
		]
		assert.deepEqual(pairs.map((m) => m[1]).sort(), keys, theme)
		for (const m of pairs) assert.deepEqual([m[2], m[3]], [values, m[1]])
	}
})

test('every brand scale restates the brandScale group', () => {
	const keys = Object.keys(group(tokens, 'brandScale')).sort()
	assert.equal(
		brandModules.length,
		26,
		'a module per Radix accent, plus signage (composed)',
	)
	for (const source of brandModules) {
		const names = [
			...source.matchAll(
				/export const (\w+) = stylex\.createTheme\(brandScale,/g,
			),
		].map((m) => m[1])
		assert.deepEqual(names, ['scaleLight', 'scaleDark', 'scaleSystem'])
		for (const name of names) {
			const themed = Object.keys(group(source, name)).sort()
			assert.deepEqual(themed, keys, name)
		}
	}
})

test('every gray theme restates its whole group', () => {
	assert.equal(grayModules.length, 5, 'a module per Radix gray')
	for (const source of grayModules)
		for (const [vars, suffix] of [
			['palette', 'Palette'],
			['surfaces', 'Surfaces'],
		]) {
			const keys = Object.keys(group(tokens, vars)).sort()
			for (const mode of ['light', 'dark', 'system']) {
				const themed = Object.keys(group(source, `${mode}${suffix}`)).sort()
				assert.deepEqual(themed, keys, `${mode}${suffix}`)
			}
		}
})

test('every system theme restates its whole group', () => {
	const groups = [
		...systemThemes.matchAll(
			/export const (\w+) = stylex\.createTheme\((\w+),/g,
		),
	].map((m) => [m[1], m[2]])
	// FF's palette, surfaces and shadows (the grays' and brands' are above).
	assert.equal(groups.length, 3)
	for (const [name, vars] of groups) {
		const keys = Object.keys(group(tokens, vars)).sort()
		const themed = Object.keys(group(systemThemes, name)).sort()
		assert.deepEqual(themed, keys, name)
	}
})

test('every status mode theme restates its roles; the scales are opt-in', () => {
	const vars = read('src/styles/status.stylex.ts')
	const themes = read('src/styles/status-themes.stylex.ts')
	const scales = read('src/styles/status-scales.stylex.ts')
	const scaleThemes = read('src/styles/status-scale-themes.stylex.ts')
	const roles = read('src/styles/status-roles.stylex.ts')
	// The brand vocabulary, plus what highContrast and the focus ring read.
	const roleKeys = [
		...Object.keys(group(tokens, 'brandPalette')).filter((key) =>
			[
				'primary',
				'primaryHover',
				'primaryForeground',
				'soft',
				'softActive',
				'text',
				'border',
			].includes(key),
		),
		'high',
		'onHigh',
		'ring',
	].sort()
	// The status scales are the brandScale shape without the ground pairs
	// (regions stand on a brand, never on a status).
	const groundKeys = [
		'solid',
		'onSolid',
		'onSolidMuted',
		'solidShade',
		'tint',
		'onTint',
		'onTintMuted',
	]
	const scaleKeys = Object.keys(group(tokens, 'brandScale'))
		.filter((key) => !groundKeys.includes(key))
		.sort()
	for (const status of ['danger', 'success', 'warning', 'info']) {
		assert.deepEqual(
			Object.keys(group(vars, status)).sort(),
			roleKeys,
			`${status} roles`,
		)
		assert.doesNotMatch(vars, new RegExp(`${status}Scale`))
		assert.deepEqual(
			Object.keys(group(scales, `${status}Scale`)).sort(),
			scaleKeys,
			`${status}Scale is the brandScale shape`,
		)
		assert.deepEqual(
			keysOf(roles, `${status}Roles`),
			roleKeys,
			`${status}Roles maps every role`,
		)
		for (const mode of ['Light', 'Dark', 'System']) {
			assert.deepEqual(
				Object.keys(group(themes, `${status}${mode}`)).sort(),
				roleKeys,
				`${status}${mode}`,
			)
			assert.deepEqual(
				Object.keys(group(scaleThemes, `${status}Scale${mode}`)).sort(),
				scaleKeys,
				`${status}Scale${mode}`,
			)
		}
	}
	// The default theme carries roles only: no scale module is in its graph.
	assert.doesNotMatch(themes, /Scale/)
	assert.doesNotMatch(read('src/styles/color.stylex.ts'), /status-scales/)
	// FF's own solid fills survive as `primary` of the stock modes.
	assert.match(group(themes, 'dangerLight').primary, /^#EF4444$/)
	assert.match(group(themes, 'dangerDark').primary, /^#FCA5A5$/)
})

test('the brand scales are generated from @radix-ui/colors', () => {
	execFileSync('bun', ['scripts/generate-scales.mjs', '--check'], {
		stdio: 'inherit',
	})
})

const keysOf = (source, name) => {
	const start = source.indexOf(`${name} = stylex.createTheme`)
	assert.notEqual(start, -1, `missing ${name}`)
	const body = source.slice(start, source.indexOf('\n})', start))
	return [...body.matchAll(/^\t(\w+):/gm)].map((m) => m[1]).sort()
}

test('app gray roles are whole mode bundles over grayScale', () => {
	const source = read('src/styles/gray-roles.stylex.ts')
	const colorKeys = Object.keys(group(tokens, 'palette')).sort()
	for (const mode of ['light', 'dark', 'system'])
		assert.deepEqual(keysOf(source, `${mode}Palette`), colorKeys, mode)
	assert.deepEqual(
		keysOf(source, 'graySurfaces'),
		Object.keys(group(tokens, 'surfaces')).sort(),
	)
	// The neutral roles follow the app; the status scales stay Glaze's.
	const light = source.slice(source.indexOf('lightPalette ='))
	assert.match(light, /\tforeground: grayScale\.step12,/)
	assert.match(light, /\tbackground: grayScale\.background,/)
	assert.match(source, /\.\.\.statusLight\]/)
	assert.doesNotMatch(light, /\tdestructive:/)
})
