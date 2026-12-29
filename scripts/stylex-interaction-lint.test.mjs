import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { RuleTester } from 'vite-plus/lint/plugins-dev'

import plugin, {
	glaze,
	recommendedRules,
} from '../src/lint/stylex-interaction.js'
import repoPlugin from '../tooling/lint/glaze-repo.js'

describe('shareable config', () => {
	it('recommendedRules enables every rule of the plugin at error', () => {
		assert.deepEqual(
			recommendedRules,
			Object.fromEntries(
				Object.keys(plugin.rules).map((name) => [
					`glaze-stylex/${name}`,
					'error',
				]),
			),
		)
	})

	it('glaze() is a harness contribution: the plugin and every rule on files', () => {
		const files = ['apps/web/**']
		assert.deepEqual(glaze({ files }), {
			name: 'glaze',
			jsPlugins: ['@celados/glaze/lint'],
			overrides: [{ files, rules: recommendedRules }],
		})
		assert.deepEqual(
			glaze({ files, exclude: ['apps/web/legacy/**'] }).overrides[0]
				.excludeFiles,
			['apps/web/legacy/**'],
		)
		assert.throws(() => glaze({ files: [] }), TypeError)
	})

	it('configs.recommended is a flat config that carries the plugin', () => {
		const config = plugin.configs.recommended
		assert.equal(config.plugins['glaze-stylex'], plugin)
		assert.equal(config.rules, recommendedRules)
		assert.equal(plugin.meta.name, 'glaze-stylex')
	})
})

RuleTester.describe = describe
RuleTester.it = it

const tester = new RuleTester({
	languageOptions: { parserOptions: { lang: 'tsx' } },
})
const head = `import * as stylex from '@stylexjs/stylex'
const canHover = '@media (hover: hover) and (pointer: fine)'
`
const css = (body) => `${head}export const s = stylex.create(${body})`

tester.run('gated-hover', plugin.rules['gated-hover'], {
	valid: [
		css(
			`{ a: { color: { default: 'a', ':hover': { default: null, [canHover]: 'b' } } } }`,
		),
		css(
			`{ a: { color: { default: 'a', [canHover]: { default: null, ':hover': 'b', ':disabled:hover': 'a' } } } }`,
		),
		css(
			`{ a: { opacity: { default: 1, [canHover]: { default: 0, [stylex.when.ancestor(':hover', m)]: 1 } } } }`,
		),
	],
	invalid: [
		{
			code: css(`{ a: { color: { default: 'a', ':hover': 'b' } } }`),
			errors: 1,
		},
		{
			code: css(`{ a: { color: { default: 'a', ':not(:hover)': 'b' } } }`),
			errors: 1,
		},
		{
			code: `${head}const off = ':is([data-off])'\nexport const s = stylex.create({ a: { color: { default: 'a', [\`\${off}:hover\`]: 'b' } } })`,
			errors: 1,
		},
		{
			code: css(
				`{ a: { opacity: { default: 0, [stylex.when.ancestor(':hover', m)]: 1 } } }`,
			),
			errors: 1,
		},
		{
			code: css(
				`{ a: { color: { default: 'a', ':hover': { default: 'a', [canHover]: 'b' } } } }`,
			),
			errors: [{ messageId: 'touchDefault' }],
		},
		// Review: a computed key the rule cannot read may be an ungated hover.
		{
			code: `${head}const hover = () => ':hover'\nexport const s = stylex.create({ a: { color: { default: 'a', [hover()]: 'b' } } })`,
			errors: [{ messageId: 'unresolved' }],
		},
		{
			code: `${head}const local = pick()\nexport const s = stylex.create({ a: { color: { default: 'a', [local]: 'b' } } })`,
			errors: [{ messageId: 'unresolved' }],
		},
	],
})

tester.run('gated-press', plugin.rules['gated-press'], {
	valid: [
		css(
			`{ a: { color: { default: 'a', ':active': 'c', ':hover': { default: null, [canHover]: { default: 'b', ':active': 'c' } } } } }`,
		),
		css(
			`{ a: { color: { default: 'a', ':hover': { default: null, [canHover]: 'b' }, ':active': { default: 'c', [canHover]: 'c' } } } }`,
		),
		css(
			`{ a: { color: { default: 'a', ':active': 'c', [canHover]: { default: null, ':hover': 'b', ':active': 'c' } } } }`,
		),
		css(`{ a: { color: { default: 'a', ':active': 'c' } } }`),
	],
	invalid: [
		{
			code: css(
				`{ a: { color: { default: 'a', ':hover': { default: null, [canHover]: 'b' }, ':active': 'c' } } }`,
			),
			errors: 1,
		},
		// Review: a press only inside the hover branch never shows on touch.
		{
			code: css(
				`{ a: { color: { default: 'a', ':hover': { default: null, [canHover]: { default: 'b', ':active': 'c' } } } } }`,
			),
			errors: [{ messageId: 'touchPress' }],
		},
	],
})

tester.run('media-siblings', plugin.rules['media-siblings'], {
	valid: [
		css(
			`{ a: { padding: { default: 8, '@media (min-width: 768px)': 16, [canHover]: { default: 8, '@media (min-width: 768px)': 16 } } } }`,
		),
		css(
			`{ a: { padding: { default: 8, '@media (min-width: 640px)': 12, '@media (min-width: 1024px)': 16 } } }`,
		),
		// Review: a breakpoint written after the gate deliberately overrides it.
		css(
			`{ a: { padding: { default: 8, [canHover]: 12, '@media (min-width: 768px)': 16 } } }`,
		),
	],
	invalid: [
		{
			code: css(
				`{ a: { padding: { default: 8, '@media (min-width: 768px)': 16, [canHover]: 12 } } }`,
			),
			errors: [{ messageId: 'sibling' }],
		},
		{
			code: css(
				`{ a: { padding: { default: 8, [media.mobile]: 4, '@media (min-width: 768px)': 16 } } }`,
			),
			errors: [{ messageId: 'mixed' }],
		},
		{
			code: `${head}import { mobile } from './media.stylex'\nexport const s = stylex.create({ a: { padding: { default: 8, [mobile]: 4, '@media (min-width: 768px)': 16 } } })`,
			errors: [{ messageId: 'mixed' }],
		},
	],
})

tester.run('focus-outline', plugin.rules['focus-outline'], {
	valid: [
		css(
			`{ a: { outline: { default: 'none', ':focus-visible': '2px solid red' } } }`,
		),
		css(
			`{ a: { outline: 'none', boxShadow: { default: null, ':focus-visible': 'red' } } }`,
		),
	],
	invalid: [
		{ code: css(`{ a: { outline: 'none' } }`), errors: 1 },
		// Review: dynamic namespaces count, and a focus value of none is no ring.
		{ code: css(`{ a: (x) => ({ outline: 'none', width: x }) }`), errors: 1 },
		{
			code: css(
				`{ a: { outline: { default: 'none', ':focus-visible': 'none' } } }`,
			),
			errors: 1,
		},
	],
})

tester.run('no-conflicting-attrs', plugin.rules['no-conflicting-attrs'], {
	valid: [
		`const a = <div {...stylex.attrs(s.a)} />`,
		`const a = <div {...stylex.attrs(s.a)} class={[stylex.attrs(s.a).class, props.class]} />`,
		`const sx = () => stylex.attrs(s.a)\nconst a = <div {...sx()} class={classes(sx(), props.class)} />`,
		`const sx = stylex.props(s.a)\nconst className = [sx.className, extra].join(' ')\nconst a = <div {...sx} className={className} />`,
	],
	invalid: [
		{
			code: `const a = <div class={props.class} {...stylex.attrs(s.a)} />`,
			errors: [{ messageId: 'dropped' }],
		},
		{
			code: `const a = <div {...stylex.attrs(s.a)} class={props.class} />`,
			errors: [{ messageId: 'replaces' }],
		},
		// Review: a bound result, an unrelated `.class`, and a later spread.
		{
			code: `const sx = stylex.attrs(s.a)\nconst a = <div {...sx} class={props.class} />`,
			errors: [{ messageId: 'replaces' }],
		},
		{
			code: `const a = <div {...stylex.attrs(s.a)} class={other.class} />`,
			errors: [{ messageId: 'replaces' }],
		},
		{
			code: `const a = <div {...stylex.attrs(s.a)} class={stylex.attrs(s.a).class} {...stylex.attrs(s.b)} />`,
			errors: [{ messageId: 'dropped' }],
		},
		{
			code: `const a = <div {...mergeProps(p, stylex.props(s.a))} style={{ top: y }} />`,
			errors: [{ messageId: 'style' }],
		},
	],
})

const vars = `import * as stylex from '@stylexjs/stylex'
import { colors, shape } from './tokens.stylex'
import { statusLight } from './status.stylex'
`
const stylexFile = (body, filename = 'x.stylex.ts') => ({
	code: `${vars}${body}`,
	filename,
})

tester.run('no-module-var-read', plugin.rules['no-module-var-read'], {
	valid: [
		// A function body is evaluated at call time, inside the create call.
		stylexFile(
			'const ring = () => `0 0 0 1px ${colors.border}`\nexport const s = stylex.create({ a: { boxShadow: ring(), color: colors.foreground } })',
		),
		// Theme bundles name bindings without reading them.
		stylexFile('export const light = [statusLight, ...statusLight]'),
		stylexFile('export const themes = { light: [statusLight] }'),
		// Runtime data: exported, or read outside the compiled calls. Theme
		// bundles composed from Glaze's stay.
		stylexFile('export const light = [...themes.system, ...shapes.pill]'),
		stylexFile('export const viewBase = themes.system'),
		stylexFile(
			'const base = [...themes.system]\nexport const s = stylex.create({ a: { color: colors.foreground } })\nexport const root = () => stylex.props(...base)',
		),
		stylexFile('export const mix = pick(colors)'),
		stylexFile(
			'const tint = colors.border\nexport const s = stylex.create({ a: { color: tint } })\nexport const read = () => tint',
		),
		stylexFile(
			"const ease = 'linear'\nexport const s = stylex.create({ a: { transition: ease } })",
		),
		// Not a StyleX module: other files keep module state of their own.
		{
			code: `import { colors } from './tokens.stylex'\nconst cache = new Map([[colors.border, 1]])`,
			filename: 'x.ts',
		},
	],
	invalid: [
		{ ...stylexFile('const border = colors.border'), errors: 1 },
		{
			...stylexFile(
				'const ring = `0 0 0 1px ${colors.border}`\nexport const s = stylex.create({ a: { boxShadow: ring } })',
			),
			errors: 1,
		},
		{ ...stylexFile('const { border } = colors'), errors: 1 },
		{ ...stylexFile('const full = shape.round, other = colors.x'), errors: 2 },
		// Compiler-only through another compiler-only declaration.
		{
			...stylexFile(
				'const line = colors.border\nconst ring = `inset 0 0 0 1px ${line}`\nexport const s = stylex.create({ a: { boxShadow: ring } })',
			),
			errors: 1,
		},
		// A script that declares styles at top level is a StyleX module too.
		{
			...stylexFile(
				'export const s = stylex.create({ a: { color: colors.foreground } })\nconst edge = shape.round',
				'component.ts',
			),
			errors: 1,
		},
	],
})

const jsx = (body, imports = `import * as stylex from '@stylexjs/stylex'`) => ({
	code: `${imports}\nimport { toSolid } from '@celados/glaze/stylex/compose'\nexport const A = () => ${body}`,
	filename: 'a.tsx',
})

tester.run('no-raw-props-spread', plugin.rules['no-raw-props-spread'], {
	valid: [
		jsx('<div {...toSolid(stylex.props(s.a))} />'),
		jsx('<div {...stylex.attrs(s.a)} />'),
		jsx('<Part {...look.root()} />'),
		// A call to some other `props` is not StyleX's.
		jsx('<div {...other.props(s.a)} />'),
		jsx(
			'<div {...props(s.a)} />',
			`import * as stylex from '@stylexjs/stylex'`,
		),
	],
	invalid: [
		{ ...jsx('<div {...stylex.props(s.a, s.b)} />'), errors: 1 },
		{
			...jsx(
				'<DialogTitle {...sx.props(s.a)} />',
				`import * as sx from '@stylexjs/stylex'`,
			),
			errors: 1,
		},
		{
			...jsx(
				'<div {...props(s.a)} />',
				`import { props } from '@stylexjs/stylex'`,
			),
			errors: 1,
		},
		{ ...jsx('<div {...(stylex.props(s.a) as object)} />'), errors: 1 },
	],
})

tester.run('type-pair', repoPlugin.rules['type-pair'], {
	valid: [
		css(`{ a: { fontSize: size.text, lineHeight: size.bodyLine } }`),
		css(`{ a: { fontSize: 13 } }`),
		css(`{ a: { fontSize: 'inherit' } }`),
		// A line height that is not a size role is an explicit choice.
		css(`{ a: { fontSize: size.micro, lineHeight: 1 } }`),
		css(`{ a: { 'fontSize': size.caption, 'lineHeight': size.captionLine } }`),
		css(
			`{ a: { fontSize: size.subtitle, lineHeight: size.commandInputLeading } }`,
		),
		// The pair per condition: the line falls back to its default.
		css(
			`{ a: { fontSize: { default: size.text, [canHover]: size.caption }, lineHeight: { default: size.bodyLine, [canHover]: size.captionLine } } }`,
		),
		css(
			`{ a: { fontSize: { default: size.text, '@media (pointer: coarse)': '16px' }, lineHeight: size.bodyLine } }`,
		),
		css(
			`{ a: { fontSize: size.text, lineHeight: { default: size.bodyLine, ':hover': 2 } } }`,
		),
	],
	invalid: [
		{
			code: css(`{ a: { fontSize: size.text } }`),
			errors: [{ messageId: 'missing' }],
		},
		{
			code: css(
				`{ a: { fontSize: { default: size.text, [canHover]: size.caption } } }`,
			),
			errors: [{ messageId: 'missing' }],
		},
		// A mismatched pair.
		{
			code: css(`{ a: { fontSize: size.text, lineHeight: size.captionLine } }`),
			errors: [{ messageId: 'mismatch' }],
		},
		// A line height set only under :hover.
		{
			code: css(
				`{ a: { fontSize: size.text, lineHeight: { default: null, ':hover': size.bodyLine } } }`,
			),
			errors: [{ messageId: 'noDefault' }],
		},
		{
			code: css(
				`{ a: { fontSize: size.text, lineHeight: { ':hover': size.bodyLine } } }`,
			),
			errors: [{ messageId: 'noDefault' }],
		},
		// A quoted key is the same property.
		{
			code: css(`{ a: { 'fontSize': size.text } }`),
			errors: [{ messageId: 'missing' }],
		},
		{
			code: css(`{ a: { fontSize: size.text, 'lineHeight': size.titleLine } }`),
			errors: [{ messageId: 'mismatch' }],
		},
		// A condition's size with the default's line.
		{
			code: css(
				`{ a: { fontSize: { default: size.text, [canHover]: size.caption }, lineHeight: size.bodyLine } }`,
			),
			errors: [{ messageId: 'mismatch' }],
		},
		// A size role with no declared line height.
		{
			code: css(`{ a: { fontSize: size.icon, lineHeight: size.bodyLine } }`),
			errors: [{ messageId: 'unknown' }],
		},
	],
})

tester.run('native-scroll', repoPlugin.rules['native-scroll'], {
	valid: [
		css(`{ a: { overflow: 'hidden' } }`),
		css(`{ a: { overflowY: 'visible', overflowX: 'clip' } }`),
		// A strip scrolled by its own controls hides the bar beside it.
		css(`{ a: { overflowX: 'auto', scrollbarWidth: 'none' } }`),
		css(
			`{ a: { overflowX: { default: 'auto', [canHover]: 'visible' }, scrollbarWidth: 'none' } }`,
		),
		// An inline style object, hidden the same way.
		`const style = { 'overflow-x': 'auto', 'scrollbar-width': 'none' }`,
	],
	invalid: [
		{
			code: css(`{ a: { overflowY: 'auto' } }`),
			errors: [{ messageId: 'native' }],
		},
		{
			code: css(`{ a: { overflow: 'scroll' } }`),
			errors: [{ messageId: 'native' }],
		},
		// Two-value shorthand.
		{
			code: css(`{ a: { overflow: 'auto hidden' } }`),
			errors: [{ messageId: 'native' }],
		},
		// Inside a condition map.
		{
			code: css(`{ a: { overflow: { default: null, ':is(div)': 'auto' } } }`),
			errors: [{ messageId: 'native' }],
		},
		// A thin bar is still the platform's.
		{
			code: css(`{ a: { overflowY: 'auto', scrollbarWidth: 'thin' } }`),
			errors: [{ messageId: 'native' }],
		},
		// A bar hidden in only one state shows in the others.
		{
			code: css(
				`{ a: { overflowY: 'auto', scrollbarWidth: { default: 'thin', ':hover': 'none' } } }`,
			),
			errors: [{ messageId: 'native' }],
		},
		// Inline style objects, quoted kebab keys included.
		{
			code: `const style = { 'overflow-y': 'auto' }`,
			errors: [{ messageId: 'native' }],
		},
	],
})

tester.run(
	'no-unsettled-style-capture',
	repoPlugin.rules['no-unsettled-style-capture'],
	{
		valid: [
			// Settled before capturing.
			`async function t() {
				await row.hover()
				await settle(row)
				const hoverBg = await css(row, 'background-color')
			}`,
			// Negative poll followed by settle, then capture.
			`async function t() {
				await expect.poll(() => css(row, 'background-color')).not.toBe(rest)
				await settle(row)
				const hoverBg = await css(row, 'background-color')
			}`,
			// Negative poll on one element, capture on a different element.
			`async function t() {
				await expect.poll(() => css(a, 'background-color')).not.toBe(rest)
				const other = await css(b, 'border-top-color')
			}`,
			// Negative poll on style, capture of layout box on another locator.
			`async function t() {
				await expect.poll(() => css(label, 'color')).not.toBe(muted)
				const box = await row.boundingBox()
			}`,
			// Positive poll settles to the target value.
			`async function t() {
				await expect.poll(() => css(row, 'background-color')).toBe(target)
				const settled = await css(row, 'background-color')
			}`,
			// Defining a helper closure after a negative poll is not a capture.
			`async function t() {
				await expect.poll(() => ink('Duplicate')).not.toBe(muted)
				const read = async () => await ink('Duplicate')
			}`,
		],
		invalid: [
			// Checkbox / Select pattern: negative poll then immediate capture.
			{
				code: `async function t() {
					await expect.poll(() => css(rowOf(sms), 'background-color')).not.toBe(rest.bg)
					const hoverBg = await css(rowOf(sms), 'background-color')
				}`,
				errors: [{ messageId: 'unsettled' }],
			},
			// Card pattern: negative poll via evaluate(getComputedStyle), then capture.
			{
				code: `async function t() {
					await expect.poll(() => interactive.evaluate((el) => getComputedStyle(el).boxShadow)).not.toBe(restShadow)
					const hoverShadow = await interactive.evaluate((el) => getComputedStyle(el).boxShadow)
				}`,
				errors: [{ messageId: 'unsettled' }],
			},
			// Button-held pattern: waitForTimeout does not settle.
			{
				code: `async function t() {
					await expect.poll(() => fill(menuClosed)).not.toBe(rest)
					await page.waitForTimeout(300)
					const pressed = await fill(menuClosed)
				}`,
				errors: [{ messageId: 'unsettled' }],
			},
			// Toggle pattern: capture inside an object literal.
			{
				code: `async function t() {
					await expect.poll(() => surface(starred)).not.toBe('rgba(0, 0, 0, 0)')
					const held = { bg: await surface(starred), fg: await ink(starred) }
				}`,
				errors: [{ messageId: 'unsettled' }],
			},
		],
	},
)
