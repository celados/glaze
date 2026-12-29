// Self-test of scripts/lint-spring-source.mjs: spring curves have one source.
import assert from 'node:assert/strict'
import { test } from 'node:test'

import { checkSource, scan } from './lint-spring-source.mjs'

test('a linear() easing built in a template is caught', () => {
	const source =
		'export const easing = (points) => `linear(${points.join(", ")})`\n'
	const problems = checkSource('src/motion/other.ts', source)
	assert.equal(problems.length, 1)
	assert.match(problems[0], /src\/motion\/other\.ts:1: .*linear\(\)/)
})

test('a linear() easing typed by hand is caught', () => {
	const source = "export const easing = 'linear(0, 0.5, 1)'\n"
	assert.equal(checkSource('src/styles/x.stylex.ts', source).length, 1)
})

test("importing motion's easing generators is caught", () => {
	const source =
		"import { generateLinearEasing as g, createGeneratorEasing } from 'motion'\nexport const x = [g, createGeneratorEasing]\n"
	assert.equal(checkSource('src/motion/other.ts', source).length, 2)
})

test('gradients, method calls and comments are not easings', () => {
	const source = `// a \`linear()\` easing, in a comment
export const mask = 'linear-gradient(to bottom, #000, transparent)'
export const scale = d3.scale.linear().domain([0, 1])
export const flag = linear() ? 'a' : 'b'
`
	assert.deepEqual(checkSource('src/components/x.tsx', source), [])
})

test('the generator and the defaults it writes are the source', () => {
	const source = "export const easing = 'linear(0, 1)'\n"
	assert.deepEqual(checkSource('src/motion/fluid/motion-tokens.ts', source), [])
	assert.deepEqual(checkSource('src/styles/tokens.stylex.ts', source), [])
})

test('the library has one source of spring curves', () => {
	assert.deepEqual(scan().problems, [])
})
