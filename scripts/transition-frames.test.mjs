// Self-tests of the state-transition assertions (tests/transition-frames.ts).
import assert from 'node:assert/strict'
import { test } from 'node:test'

import {
	expectMonotonicToward,
	expectNeverPasses,
	springOvershoot,
} from '../tests/transition-frames.ts'

test('a change that only moves toward its target passes', () => {
	expectMonotonicToward([0, 10, 40, 80, 99.8, 100, 100], 100)
	expectMonotonicToward([100, 70, 30, 0], 0)
})

test('a change that runs back, overshoots or stops short fails', () => {
	// The indeterminate ring: a full ring first, then back to its value.
	assert.throws(
		() => expectMonotonicToward([0, 100, 80, 60, 60], 60),
		/passes 60 by 40/,
	)
	assert.throws(() => expectMonotonicToward([0, 30, 20, 60], 60), /moves away/)
	assert.throws(() => expectMonotonicToward([0, 30, 50], 60), /rests at 50/)
})

test("a spring's overshoot is allowed up to the token's, and settling back from it", () => {
	expectMonotonicToward([0, 50, 104, 101, 100], 100, { overshoot: 5 })
	assert.throws(
		() => expectMonotonicToward([0, 50, 110, 100], 100, { overshoot: 5 }),
		/more than the token's overshoot 5/,
	)
})

test('a state the change must never pass through fails on any frame', () => {
	expectNeverPasses([40, 41, 60], 100)
	assert.throws(
		() => expectNeverPasses([40, 100, 60], 100),
		/frame 1 shows 100/,
	)
})

test("the overshoot comes from the tier's generated curve", () => {
	const tokens = `moderateSpringEasing: 'linear(0, 0.5, 1, 1)',\nslowSpringEasing:\n\t\t'linear(0, 0.7, 1.04, 0.99, 1)',`
	assert.equal(springOvershoot('moderate', tokens), 0)
	assert.ok(Math.abs(springOvershoot('slow', tokens) - 0.04) < 1e-9)
	// The repository's own tokens parse.
	for (const tier of ['fast', 'moderate', 'slow'])
		assert.ok(springOvershoot(tier) >= 0)
})
