// One source of spring curves (docs/ui-sdk-migration/conventions.md, "CSS
// motion"). A spring CSS runs is a `linear()` easing with a settle time, and
// both come from `springCss()` in src/motion/fluid/motion-tokens.ts: the
// defaults it writes into src/styles/tokens.stylex.ts, and `motionTheme()` for
// a retuned theme. A second generator, or a curve typed by hand, drifts from
// the tier it claims to follow (the toast stack's own sampler gave 256ms where
// the tokens give 250ms).
//
// So in `src/`, outside those two files, no string holds a `linear()` easing and
// nothing imports motion's easing generators. Run by `bunx vp run lint`; tested by
// scripts/spring-source.test.mjs.
import { readFileSync } from 'node:fs'

import { isMain, parse, visit, walk } from './source-ast.mjs'

/** The generator, and the defaults it writes. */
const sources = new Set([
	'src/motion/fluid/motion-tokens.ts',
	'src/styles/tokens.stylex.ts',
	// The chart springs (docs/charts/port-plan.md): sampled per animation from the
	// live position and velocity, so no fixed tier or token can hold them; their
	// values are bklit's, held frame by frame by the chart oracle.
	'src/motion/chart/spring-animate.ts',
	'src/motion/chart/spring-curve.ts',
	'src/motion/chart/live-head-ease.ts',
	// The lightbox pull-to-dismiss snap-back (docs/provenance.md, ramka): sampled
	// on release from the drag's position and velocity, like the chart springs;
	// the values are ramka's, kept for the feel. pull-to-dismiss feature-detects
	// `linear()` support.
	'src/lightbox/pull-math.ts',
	'src/lightbox/pull-to-dismiss.ts',
])

const generators = new Set(['generateLinearEasing', 'createGeneratorEasing'])

/** `linear(` as an easing, not `linear-gradient(` or a `.linear(` call. */
const easing = /(^|[^-\w.])linear\(/

const lineOf = (source, offset) => source.slice(0, offset).split('\n').length

/** Problems in one module, as `file:line: message`. */
export function checkSource(file, source) {
	if (sources.has(file)) return []
	const problems = []
	const at = (node) => `${file}:${lineOf(source, node.start)}`
	const { program } = parse(file, source)
	visit(program, (node) => {
		if (node.type === 'ImportSpecifier') {
			const name = node.imported.name ?? node.imported.value
			if (generators.has(name))
				problems.push(
					`${at(node)}: ${name} builds a spring curve; take it from springCss() or the motion tokens`,
				)
			return
		}
		const text =
			node.type === 'Literal' && typeof node.value === 'string'
				? node.value
				: node.type === 'TemplateElement'
					? (node.value.cooked ?? node.value.raw)
					: undefined
		if (text !== undefined && easing.test(text))
			problems.push(
				`${at(node)}: a linear() easing written here; read motion.<tier>SpringEasing, or call springCss()`,
			)
	})
	return problems
}

/** Every module under `src/`. */
export function scan(root = process.cwd()) {
	const problems = []
	let files = 0
	for (const file of walk(root, 'src')) {
		if (file.endsWith('.d.ts')) continue
		const source = readFileSync(`${root}/${file}`, 'utf8')
		files++
		if (!source.includes('linear(') && !source.includes('GeneratorEasing'))
			continue
		problems.push(...checkSource(file, source))
	}
	return { problems, files }
}

if (isMain(import.meta.url)) {
	const { problems, files } = scan()
	for (const problem of problems) console.error(problem)
	if (problems.length) process.exit(1)
	console.log(`Spring curves: ${files} modules, one source`)
}
