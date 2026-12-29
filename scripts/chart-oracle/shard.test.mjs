import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { test } from 'node:test'

import {
	compareVerdicts,
	decodeWeights,
	encodeWeights,
	mergeSummaries,
	pairKey,
	parseShard,
	planShards,
	dropRun,
	fetchSummaries,
	publishSummary,
	readSummary,
	runnerCommand,
	runRef,
	serialProblems,
	SUMMARY_PREFIX,
} from './shard.mjs'

const pairs = ['a', 'b', 'c', 'd', 'e'].flatMap((id) =>
	['light', 'dark'].map((theme) => ({ case: id, theme })),
)

test('shards are disjoint, cover every pair and keep suite order', () => {
	for (const weights of [
		null,
		{ 'a|light': 9000, 'c|dark': 100, 'e|light': 4000 },
	]) {
		for (const n of [1, 2, 3, 4]) {
			const { shards } = planShards(pairs, n, weights)
			const keys = shards.flat().map(pairKey)
			assert.equal(keys.length, pairs.length)
			assert.deepEqual(new Set(keys), new Set(pairs.map(pairKey)))
			for (const s of shards) {
				const idx = s.map((p) => pairs.indexOf(p))
				assert.deepEqual(
					idx,
					[...idx].sort((x, y) => x - y),
				)
			}
		}
	}
})

test('the plan is a pure function of pairs, count and weights', () => {
	const w = { 'a|light': 9000, 'b|dark': 3000 }
	assert.equal(planShards(pairs, 3, w).id, planShards(pairs, 3, { ...w }).id)
	assert.notEqual(planShards(pairs, 3, w).id, planShards(pairs, 3, null).id)
	assert.notEqual(planShards(pairs, 3).id, planShards(pairs, 2).id)
	assert.deepEqual(decodeWeights(encodeWeights(w)), w)
})

test('weights balance the shards longest first', () => {
	const w = Object.fromEntries(
		pairs.map((p, i) => [pairKey(p), i === 0 ? 10000 : 1000]),
	)
	const { shards } = planShards(pairs, 3, w)
	const load = shards.map((s) => s.reduce((a, p) => a + w[pairKey(p)], 0))
	assert.equal(shards[0].length, 1, 'the heavy pair runs alone')
	assert.ok(Math.max(...load) === 10000)
})

test('more shards than pairs leaves an empty shard', () => {
	const { shards } = planShards(pairs.slice(0, 2), 3)
	assert.equal(shards[2].length, 0)
})

test('parseShard rejects out-of-range specs', () => {
	assert.deepEqual(parseShard('2/3'), { index: 2, count: 3 })
	for (const bad of ['0/3', '4/3', '1/0', '3', 'a/b', undefined])
		assert.throws(() => parseShard(bad))
})

const SHA = 'a'.repeat(40)
const summaries = (n = 3, over = {}) => {
	const { shards, id } = planShards(pairs, n)
	return shards.map((s, i) => ({
		sha: SHA,
		dirty: false,
		self: false,
		whole: true,
		shard: { index: i + 1, count: n },
		plan: id,
		total: pairs.length,
		failures: [],
		results: s.map((p) => ({ ...p, ok: true, ms: 1000 })),
		wallMs: 1000,
		...(over[i + 1] ?? {}),
	}))
}

test('green shards on one commit merge into one green run', () => {
	const m = mergeSummaries(summaries())
	assert.equal(m.ok, true)
	assert.equal(m.passed, pairs.length)
	assert.deepEqual(m.problems, [])
})

test('a failing pair in one shard fails the merged run', () => {
	const s = summaries()
	s[1].results[0].ok = false
	s[1].failures = [{ ...s[1].results[0], reasons: ['shot x: 1% pixels'] }]
	const m = mergeSummaries(s)
	assert.equal(m.ok, false)
	assert.equal(m.failed, 1)
})

test('a missing shard, a SHA mismatch, a dirty, narrowed or self shard is not a whole run', () => {
	const cases = [
		[summaries().slice(0, 2), /shard 3\/3 missing/],
		[summaries(3, { 2: { sha: 'b'.repeat(40) } }), /differs from/],
		[summaries(3, { 2: { shard: { index: 4, count: 3 } } }), /index out of/],
		[summaries(3, { 1: { dirty: undefined } }), /not clean/],
		[summaries(3, { 1: { dirty: true } }), /not clean/],
		[summaries(3, { 3: { whole: false } }), /not a whole run/],
		[summaries(3, { 2: { self: true } }), /--self/],
		[summaries(3, { 2: { plan: 'other' } }), /plan other differs/],
		[[...summaries(), summaries()[0]], /reported 2 times/],
	]
	for (const [s, re] of cases) {
		const m = mergeSummaries(s)
		assert.equal(m.ok, false)
		assert.ok(
			m.problems.some((p) => re.test(p)),
			`${re}: ${m.problems.join('; ')}`,
		)
	}
	assert.match(
		mergeSummaries(summaries(), { sha: 'zzz' }).problems.join(),
		/not the expected/,
	)
})

test('compareVerdicts names pairs whose verdict differs or that one run lacks', () => {
	const a = [
		{ case: 'a', theme: 'light', ok: true },
		{ case: 'b', theme: 'light', ok: false },
	]
	assert.deepEqual(compareVerdicts(a, a), [])
	assert.deepEqual(
		compareVerdicts(a, [{ case: 'a', theme: 'light', ok: false }]),
		['a|light: true vs false', 'b|light: false vs absent'],
	)
})

test('a shard that ran other pairs than its plan names is caught', () => {
	const s = summaries()
	const moved = s[0].results.pop()
	s[1].results.push(moved)
	s[1].results.sort(
		(a, b) =>
			pairs.findIndex((p) => pairKey(p) === pairKey(a)) -
			pairs.findIndex((p) => pairKey(p) === pairKey(b)),
	)
	const m = mergeSummaries(s)
	assert.equal(m.ok, false)
	assert.match(m.problems.join(), /not plan/)
})

test('an empty merge reports instead of throwing', () => {
	const m = mergeSummaries([])
	assert.equal(m.ok, false)
	assert.deepEqual(m.failures, [])
})

test('readSummary takes only a log whose last line is its one summary', () => {
	const dir = mkdtempSync(path.join(tmpdir(), 'oracle-shard-'))
	const json = JSON.stringify(summaries()[0])
	const file = (name, text) => {
		const f = path.join(dir, name)
		writeFileSync(f, text)
		return f
	}
	assert.equal(
		readSummary(file('ok.log', `ok a\n${SUMMARY_PREFIX}${json}\n`)).sha,
		SHA,
	)
	assert.equal(readSummary(file('bare.json', json)).sha, SHA)
	assert.throws(() =>
		readSummary(
			file('crash.log', `${SUMMARY_PREFIX}${json}\nTypeError: boom\n`),
		),
	)
	assert.throws(() =>
		readSummary(
			file('twice.log', `${SUMMARY_PREFIX}${json}\n${SUMMARY_PREFIX}${json}\n`),
		),
	)
})

test('a serial run to compare against must be a clean whole run on the same commit', () => {
	const serial = {
		sha: SHA,
		shard: { index: 1, count: 1 },
		whole: true,
		self: false,
		dirty: false,
	}
	assert.deepEqual(serialProblems(serial, SHA), [])
	assert.equal(
		serialProblems({ ...serial, sha: 'b'.repeat(40) }, SHA).length,
		1,
	)
	assert.equal(serialProblems({ ...serial, whole: false }, SHA).length, 1)
})

test('invalid weights fall back to the mean', () => {
	const a = planShards(pairs, 3, {
		'a|light': 'x',
		'b|light': -5,
		'c|light': 2000,
	})
	const b = planShards(pairs, 3, { 'c|light': 2000 })
	assert.equal(a.id, b.id)
})

test('a run id other than the collected one is not part of the run', () => {
	const s = summaries().map((x) => ({ ...x, run: 'r1' }))
	assert.equal(mergeSummaries(s, { run: 'r1' }).ok, true)
	s[2].run = 'r0'
	assert.match(
		mergeSummaries(s, { run: 'r1' }).problems.join(),
		/run r0 is not r1/,
	)
})

test('summaries travel through refs/chart-oracle/<run>/<i> on the remote and are dropped after', () => {
	const dir = mkdtempSync(path.join(tmpdir(), 'oracle-refs-'))
	const g = (cwd, ...args) =>
		execFileSync('git', args, { cwd, encoding: 'utf8' }).trim()
	const origin = path.join(dir, 'origin.git')
	g(dir, 'init', '-q', '--bare', origin)
	const runner = path.join(dir, 'runner')
	const collector = path.join(dir, 'collector')
	for (const r of [runner, collector]) {
		g(dir, 'init', '-q', r)
		g(r, 'remote', 'add', 'origin', origin)
	}
	const sent = summaries().map((x) => ({ ...x, run: 'abc-1' }))
	for (const x of sent)
		assert.equal(
			publishSummary(x, { cwd: runner }),
			runRef('abc-1', x.shard.index),
		)
	// A shard's slot is written once: rerunning one shard into a run is refused.
	assert.throws(() =>
		publishSummary({ ...sent[0], passed: 0 }, { cwd: runner }),
	)
	const got = fetchSummaries('abc-1', { cwd: collector })
	assert.equal(got.length, 3)
	assert.equal(
		mergeSummaries(
			got.map((f) => f.summary),
			{ run: 'abc-1', sha: SHA },
		).ok,
		true,
	)
	assert.deepEqual(fetchSummaries('other', { cwd: collector }), [])
	dropRun(
		got.map((f) => f.ref),
		{ cwd: collector },
	)
	assert.equal(g(origin, 'for-each-ref', 'refs/chart-oracle/'), '')
})

test('the runner command pins the commit, checks the machine and publishes under the run', () => {
	const cmd = runnerCommand({
		sha: SHA,
		index: 2,
		count: 3,
		weights: 'W_x-1',
		run: 'abc-1',
	})
	assert.match(cmd, /^bash -c '/)
	assert.match(cmd, new RegExp(`checkout -q --detach ${SHA}`))
	assert.match(cmd, /chart:oracle:doctor --fix/)
	assert.match(cmd, /--shard 2\/3 --weights W_x-1 --run abc-1'$/)
	assert.doesNotMatch(cmd.slice(9, -1), /'/)
})

test('summaries of two runs never merge, with or without a run to collect', () => {
	const s = summaries().map((x) => ({ ...x, run: 'r1' }))
	s[1].run = 'r2'
	assert.match(mergeSummaries(s).problems.join(), /run r2 is not r1/)
})

test('a run dispatched as n shards needs n shards, not a self-consistent smaller split', () => {
	const m = mergeSummaries(summaries(2), { count: 3 })
	assert.match(m.problems.join(), /dispatched as 3/)
})
