// Self-test of scripts/lint-motion-themes.mjs: a static motion theme that
// retunes a tier must restate the tier's generated CSS spring with it.
import assert from 'node:assert/strict'
import { test } from 'node:test'

import { motionTokens } from '../src/motion/fluid/motion-tokens.ts'
import { loadTiers } from './generate-reveal.mjs'
import { checkSource, scan } from './lint-motion-themes.mjs'

const tier = {
	moderate: { duration: 0.4, bounce: 0.1, exit: { duration: 0.2 } },
}
const retuned = motionTokens({ ...loadTiers(), ...tier })
const keys = [
	'moderate',
	'moderateExit',
	'moderateDuration',
	'moderateSpringDuration',
	'moderateSpringEasing',
]
const theme = (entries) => `import * as stylex from '@stylexjs/stylex'
import { motion } from '../src/styles/tokens.stylex'
export const t = stylex.createTheme(motion, {
${Object.entries(entries)
	.map(([key, value]) => `\t${key}: '${value}',`)
	.join('\n')}
})
`
const pick = (names, values = retuned) =>
	Object.fromEntries(names.map((key) => [key, values[key]]))

test('a theme that restates a whole tier from motionTokens() passes', () => {
	assert.deepEqual(checkSource('theme.ts', theme(pick(keys))), [])
})

test('retuning the spring data alone is caught', () => {
	const problems = checkSource('theme.ts', theme(pick(['moderate'])))
	assert.equal(problems.length, 1)
	assert.match(problems[0], /theme\.ts:3: .*moderateSpringDuration/)
	assert.match(problems[0], /moderateSpringEasing/)
})

test('retuning the exit alone is caught', () => {
	const problems = checkSource('theme.ts', theme(pick(['moderateExit'])))
	assert.equal(problems.length, 1)
	assert.match(problems[0], /moderate.*moderateSpringDuration/)
})

test('a spring curve that does not match the tier is caught', () => {
	const stale = { ...pick(keys), moderateSpringEasing: 'linear(0, 1)' }
	const problems = checkSource('theme.ts', theme(stale))
	assert.equal(problems.length, 1)
	assert.match(problems[0], /moderateSpringEasing.*motionTokens\(\)/)
})

test('a curve kept from the defaults after retuning the data is caught', () => {
	const defaults = motionTokens(loadTiers())
	const mixed = {
		...pick(keys),
		moderateSpringDuration: defaults.moderateSpringDuration,
		moderateSpringEasing: defaults.moderateSpringEasing,
	}
	const problems = checkSource('theme.ts', theme(mixed))
	assert.equal(problems.length, 2)
})

test('untouched tiers and other groups are not checked', () => {
	assert.deepEqual(checkSource('theme.ts', theme({ colorFade: '120ms' })), [])
	const other = `import * as stylex from '@stylexjs/stylex'
import { font } from './tokens.stylex'
export const t = stylex.createTheme(font, { moderate: '1' })
`
	assert.deepEqual(checkSource('other.ts', other), [])
})

test("a value that is not a literal can't be verified and is reported", () => {
	const source = theme(pick(keys)).replace(
		`moderate: '${retuned.moderate}'`,
		'moderate: d',
	)
	assert.notEqual(source, theme(pick(keys)))
	const problems = checkSource('theme.ts', `const d = '0.4 0.1'\n${source}`)
	assert.equal(problems.length, 1)
	assert.match(problems[0], /literal/)
})

// A theme is found by what its names are bound to, not by how they are spelled.
const aliased = {
	'a renamed motion import': `import * as stylex from '@stylexjs/stylex'
import { motion as m } from '../src/styles/tokens.stylex'
export const t = stylex.createTheme(m, { moderate: '0.4 0.1' })
`,
	'a renamed createTheme import': `import { createTheme as theme } from '@stylexjs/stylex'
import { motion } from '../src/styles/tokens.stylex'
export const t = theme(motion, { moderate: '0.4 0.1' })
`,
	'a namespace member': `import * as stylex from '@stylexjs/stylex'
import * as tokens from '../src/styles/tokens.stylex'
export const t = stylex.createTheme(tokens.motion, { moderate: '0.4 0.1' })
`,
	'local consts': `import * as stylex from '@stylexjs/stylex'
import { motion } from '../src/styles/tokens.stylex'
const group = motion
const make = stylex.createTheme
export const t = make(group, { moderate: '0.4 0.1' })
`,
	'a destructured createTheme': `import * as stylex from '@stylexjs/stylex'
import { motion as m } from '../src/styles/tokens.stylex'
const { createTheme: make } = stylex
export const t = make(m, { moderate: '0.4 0.1' })
`,
}
for (const [name, source] of Object.entries(aliased))
	test(`${name} is still a motion theme`, () => {
		const problems = checkSource('theme.ts', source)
		assert.equal(problems.length, 1, source)
		assert.match(problems[0], /moderateSpringDuration/)
	})

test('another group under an alias is not a motion theme', () => {
	const source = `import * as stylex from '@stylexjs/stylex'
import { colors as m } from '../src/styles/tokens.stylex'
export const t = stylex.createTheme(m, { moderate: '0.4 0.1' })
`
	assert.deepEqual(checkSource('theme.ts', source), [])
})

test("the repository's motion themes are consistent", () => {
	const { problems, themes } = scan()
	assert.deepEqual(problems, [])
	// .storybook/motion-tempo.stylex.ts at least.
	assert.ok(themes >= 1, `${themes} themes`)
})
