import assert from 'node:assert/strict'
import { test } from 'node:test'

import { motionContract } from './motion-contract.mjs'

const trace = (poses, staticReason) => ({
	rows: poses.map((pose, t) => ({ t, mark: pose === null ? [] : [pose] })),
	probes: ['mark'],
	staticReason,
})
const rest = [0, 0, 10, 10, 1]

test('stationary probes fail unless the case explains their static geometry', () => {
	assert.equal(
		motionContract(trace([rest, rest])).error,
		'reference probes are static',
	)
	assert.deepEqual(motionContract(trace([rest, rest], 'Only fill changes.')), {
		moves: false,
		error: null,
	})
})

test('a moving probe passes and rejects a stale static declaration', () => {
	const poses = [rest, [10, 0, 10, 10, 1]]
	assert.deepEqual(motionContract(trace(poses)), { moves: true, error: null })
	assert.equal(
		motionContract(trace(poses, 'Only fill changes.')).error,
		'reference moved despite static declaration',
	)
})

test('immediate input, opacity changes, insertion and removal count as motion', () => {
	for (const poses of [
		[rest, [0, 0, 10, 10, 0.5]],
		[null, rest],
		[rest, null],
	]) {
		assert.deepEqual(motionContract(trace(poses)), { moves: true, error: null })
	}
})

test('subpixel noise and invisible probes cannot satisfy the motion guard', () => {
	for (const poses of [
		[rest, [0.01, 0, 10, 10, 1]],
		[null, null],
	]) {
		assert.equal(
			motionContract(trace(poses)).error,
			'reference probes are static',
		)
	}
})
