// Sharding for the chart oracle: one whole run split across machines, with the same verdict as a
// serial run. Rules: docs/charts/solid-translation.md#sharded-whole-runs.
//
//   bun run chart:oracle:shard dispatch <n> [--sha <sha>]   new run id + one runner command per shard
//   bun run chart:oracle:shard collect <run-id> [--sha <sha>] [--compare <serial-summary>]
//                                                          fetch the shards' published summaries and merge
//   bun run chart:oracle:shard drop <run-id>               delete an abandoned run's refs
//   bun run chart:oracle:shard merge <file...> [--sha <sha>] [--compare <serial-summary>]
//                                                          merge summaries held in files
//
// Each runner command checks out the commit in its own worktree, runs `chart:oracle:doctor --fix`,
// then `chart:oracle --shard i/n --weights <w> --run <id>`, which pushes its summary to
// `refs/chart-oracle/<id>/<i>` on origin. `collect` and `merge` exit 0 only for one green whole run.
// The split is a pure function of the selected (case, theme) pairs, the shard count and the
// weights on the command line, so every machine computes the same one. A complete collect or a
// merge records per-pair durations for the next dispatch in the main checkout's
// `.scratch/chart-oracle/durations.json`; `dispatch` writes `.scratch/chart-oracle/runs/<id>.json`.
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { parseArgs } from 'node:util'
import { gunzipSync, gzipSync } from 'node:zlib'

export const SUMMARY_PREFIX = 'CHART-ORACLE-SUMMARY '

/** `i/n` with 1 <= i <= n. */
export function parseShard(spec) {
	const m = /^(\d+)\/(\d+)$/.exec(spec ?? '')
	const index = m ? Number(m[1]) : 0
	const count = m ? Number(m[2]) : 0
	if (!m || count < 1 || index < 1 || index > count)
		throw new Error(`--shard takes i/n with 1 <= i <= n, got ${spec}`)
	return { index, count }
}

export const pairKey = (p) => `${p.case}|${p.theme}`

/** Weights travel inside the shard command: gzip + base64url of `{ "case|theme": ms }`. */
export const encodeWeights = (weights) =>
	gzipSync(JSON.stringify(weights)).toString('base64url')
export const decodeWeights = (s) =>
	JSON.parse(gunzipSync(Buffer.from(s, 'base64url')).toString('utf8'))

/**
 * Splits `pairs` (suite order) into `count` shards. With weights, longest first onto the lightest
 * shard (ties: suite order, lowest shard); a pair without a weight costs the mean of the known
 * ones. Without weights, round-robin in suite order. Returns each shard's pairs in suite order
 * and an id that names the whole split.
 */
export function planShards(pairs, count, weights = null) {
	const shards = Array.from({ length: count }, () => [])
	const weightOf = (p) => {
		const v =
			weights && Object.hasOwn(weights, pairKey(p)) ? weights[pairKey(p)] : null
		return Number.isFinite(v) && v >= 0 ? v : null
	}
	const known = pairs.map(weightOf).filter((v) => v !== null)
	if (known.length) {
		const mean = known.reduce((a, b) => a + b, 0) / known.length
		const cost = pairs.map((p) => weightOf(p) ?? mean)
		const order = pairs
			.map((_, i) => i)
			.sort((a, b) => cost[b] - cost[a] || a - b)
		const load = new Array(count).fill(0)
		for (const i of order) {
			let s = 0
			for (let k = 1; k < count; k++) if (load[k] < load[s]) s = k
			load[s] += cost[i]
			shards[s].push(i)
		}
		for (const s of shards) s.sort((a, b) => a - b)
	} else {
		pairs.forEach((_, i) => shards[i % count].push(i))
	}
	const split = shards.map((s) => s.map((i) => pairs[i]))
	return { shards: split, id: planId(split) }
}

/** Names a split: shard by shard, its pairs in suite order. */
export const planId = (split) =>
	createHash('sha256')
		.update(JSON.stringify(split.map((s) => s.map(pairKey))))
		.digest('hex')
		.slice(0, 12)

/**
 * Reads a summary from a file holding bare JSON, or a log whose last non-empty line is the
 * prefixed summary. A log with an earlier summary (an appended rerun) is refused: the last run
 * may have crashed before printing its own.
 */
export function readSummary(file) {
	const text = readFileSync(file, 'utf8').trim()
	if (text.startsWith('{')) return JSON.parse(text)
	const lines = text.split('\n')
	const last = lines.at(-1)
	const at = last.indexOf(SUMMARY_PREFIX)
	if (at === -1) throw new Error(`${file}: the last line is not a summary`)
	if (lines.filter((l) => l.includes(SUMMARY_PREFIX)).length > 1)
		throw new Error(`${file}: more than one summary (an appended log)`)
	return JSON.parse(last.slice(at + SUMMARY_PREFIX.length))
}

/**
 * Merges shard summaries into one run. Every problem that keeps the shards from counting as one
 * whole run is listed; failing pairs are listed apart. `ok` only when both lists are empty.
 */
export function mergeSummaries(summaries, { sha, run, count: expected } = {}) {
	const problems = []
	const empty = { passed: 0, failed: 0, failures: [], results: [], wallMs: 0 }
	if (summaries.length === 0)
		return { ok: false, problems: ['no summaries'], ...empty }
	const first = summaries[0]
	const count = first.shard?.count
	if (!Number.isInteger(count) || count < 1)
		return { ok: false, problems: ['summary without a shard count'], ...empty }
	if (typeof first.sha !== 'string' || !/^[0-9a-f]{40}$/.test(first.sha))
		problems.push(`sha ${first.sha} is not a commit`)
	if (typeof first.plan !== 'string') problems.push('summary without a plan')
	for (const s of summaries) {
		const name = `shard ${s.shard?.index}/${s.shard?.count}`
		if (s.shard?.count !== count)
			problems.push(`${name}: shard count differs from ${count}`)
		if (
			!Number.isInteger(s.shard?.index) ||
			s.shard.index < 1 ||
			s.shard.index > count
		)
			problems.push(`${name}: index out of 1..${count}`)
		if (s.sha !== first.sha)
			problems.push(`${name}: sha ${s.sha} differs from ${first.sha}`)
		if (s.plan !== first.plan)
			problems.push(`${name}: plan ${s.plan} differs from ${first.plan}`)
		if (s.total !== first.total)
			problems.push(`${name}: total ${s.total} differs from ${first.total}`)
		if (s.whole !== true)
			problems.push(`${name}: not a whole run (cases or theme narrowed)`)
		if (s.self !== false) problems.push(`${name}: a --self run`)
		if (s.dirty !== false)
			problems.push(
				`${name}: working tree not clean or HEAD moved during the run`,
			)
		if (!Array.isArray(s.results) || !Array.isArray(s.failures)) {
			problems.push(`${name}: malformed summary`)
			s.results = []
			s.failures = []
		}
		if (s.results.length === 0) problems.push(`${name}: ran no pairs`)
		// Summaries of one run carry one run id (or none, for logs of hand-run shards).
		const wantRun = run !== undefined ? run : first.run
		if ((s.run ?? null) !== (wantRun ?? null))
			problems.push(`${name}: run ${s.run} is not ${wantRun}`)
	}
	if (sha !== undefined && first.sha !== sha)
		problems.push(`sha ${first.sha} is not the expected ${sha}`)
	if (summaries.length !== count)
		problems.push(`${summaries.length} summaries for ${count} shards`)
	if (expected !== undefined && count !== expected)
		problems.push(
			`the shards are i/${count}, the run was dispatched as ${expected}`,
		)
	const byIndex = []
	for (let i = 1; i <= count; i++) {
		const of = summaries.filter((x) => x.shard?.index === i)
		if (of.length === 0) problems.push(`shard ${i}/${count} missing`)
		if (of.length > 1)
			problems.push(`shard ${i}/${count} reported ${of.length} times`)
		byIndex.push(of[0]?.results ?? [])
	}
	// The pairs each shard actually ran must be the split its plan id names.
	if (problems.length === 0 && planId(byIndex) !== first.plan)
		problems.push(`the pairs the shards ran are not plan ${first.plan}`)
	const results = new Map()
	for (const s of summaries)
		for (const r of s.results) {
			const key = pairKey(r)
			if (results.has(key)) problems.push(`${key} ran in more than one shard`)
			results.set(key, r)
		}
	if (results.size !== first.total)
		problems.push(`${results.size} pairs ran, the plan has ${first.total}`)
	const failures = summaries.flatMap((s) => s.failures)
	const failedResults = [...results.values()].filter((r) => r.ok !== true)
	return {
		ok:
			problems.length === 0 &&
			failures.length === 0 &&
			failedResults.length === 0,
		sha: first.sha,
		plan: first.plan,
		problems,
		passed: results.size - failedResults.length,
		failed: failedResults.length,
		failures,
		results: [...results.values()],
		wallMs: Math.max(...summaries.map((s) => s.wallMs ?? 0)),
	}
}

/** Problems that keep `serial` from being a serial whole run on `sha`. */
export function serialProblems(serial, sha) {
	const p = []
	if (serial.sha !== sha) p.push(`serial run is at ${serial.sha}, not ${sha}`)
	if (serial.shard?.count !== 1) p.push('serial run is sharded')
	if (serial.whole !== true) p.push('serial run is not whole')
	if (serial.self !== false) p.push('serial run is --self')
	if (serial.dirty !== false) p.push('serial run had a dirty tree')
	return p
}

/** Pairs whose verdict differs between two runs, or that only one of them ran. */
export function compareVerdicts(a, b) {
	const A = new Map(a.map((r) => [pairKey(r), r.ok]))
	const B = new Map(b.map((r) => [pairKey(r), r.ok]))
	const diffs = []
	for (const k of new Set([...A.keys(), ...B.keys()]))
		if (A.get(k) !== B.get(k))
			diffs.push(`${k}: ${A.get(k) ?? 'absent'} vs ${B.get(k) ?? 'absent'}`)
	return diffs
}

const mainRoot = () => {
	const root = path.resolve(import.meta.dirname, '../..')
	const common = execFileSync('git', ['rev-parse', '--git-common-dir'], {
		cwd: root,
		encoding: 'utf8',
	}).trim()
	return path.dirname(path.resolve(root, common))
}
export const durationsFile = () =>
	path.join(mainRoot(), '.scratch/chart-oracle/durations.json')

export function writeDurations(results, file = durationsFile()) {
	const weights = Object.fromEntries(
		results
			.filter((r) => Number.isFinite(r.ms))
			.map((r) => [pairKey(r), Math.round(r.ms / 100) * 100]),
	)
	mkdirSync(path.dirname(file), { recursive: true })
	writeFileSync(file, `${JSON.stringify(weights, null, '\t')}\n`)
}

const git = (args, opts = {}) =>
	execFileSync('git', args, { encoding: 'utf8', stdio: 'pipe', ...opts }).trim()

export const RUN_ID = /^[\w-]+$/
export const runRef = (run, index) => {
	if (!RUN_ID.test(run)) throw new Error(`bad run id ${run}`)
	return `refs/chart-oracle/${run}/${index}`
}

/** Pushes a shard's summary to `refs/chart-oracle/<run>/<index>` on origin (a one-file commit). */
export function publishSummary(summary, { cwd, remote = 'origin' }) {
	const blob = git(['hash-object', '-w', '--stdin'], {
		cwd,
		input: `${JSON.stringify(summary)}\n`,
	})
	const tree = git(['mktree'], {
		cwd,
		input: `100644 blob ${blob}\tsummary.json\n`,
	})
	const commit = git(
		[
			'commit-tree',
			tree,
			'-m',
			`chart-oracle ${summary.run} shard ${summary.shard.index}/${summary.shard.count} at ${summary.sha}`,
		],
		{
			cwd,
			env: {
				...process.env,
				GIT_AUTHOR_NAME: process.env.GIT_AUTHOR_NAME ?? 'chart-oracle',
				GIT_AUTHOR_EMAIL:
					process.env.GIT_AUTHOR_EMAIL ?? 'chart-oracle@localhost',
				GIT_COMMITTER_NAME: process.env.GIT_COMMITTER_NAME ?? 'chart-oracle',
				GIT_COMMITTER_EMAIL:
					process.env.GIT_COMMITTER_EMAIL ?? 'chart-oracle@localhost',
			},
		},
	)
	const ref = runRef(summary.run, summary.shard.index)
	// No force: a shard's slot is written once. Rerunning one shard into a run is refused; a failed
	// run is rerun whole under a new run id.
	git(['push', '-q', remote, `${commit}:${ref}`], { cwd })
	return ref
}

/** Fetches every published summary of a run. */
export function fetchSummaries(run, { cwd, remote = 'origin' }) {
	if (!RUN_ID.test(run)) throw new Error(`bad run id ${run}`)
	const space = `refs/chart-oracle/${run}/`
	git(['fetch', '-q', '--prune', remote, `+${space}*:${space}*`], { cwd })
	const refs = git(['for-each-ref', '--format=%(refname)', space], { cwd })
		.split('\n')
		.filter(Boolean)
	return refs.map((ref) => ({
		ref,
		summary: JSON.parse(git(['show', `${ref}:summary.json`], { cwd })),
	}))
}

/** Deletes a run's refs locally and on origin. */
export function dropRun(refs, { cwd, remote = 'origin' }) {
	if (refs.length === 0) return
	for (const r of refs) git(['update-ref', '-d', r], { cwd })
	try {
		git(['push', '-q', remote, ...refs.map((r) => `:${r}`)], { cwd })
	} catch (e) {
		console.error(
			`could not delete the run's refs on ${remote}: ${String(e?.message ?? e).split('\n')[0]}`,
		)
	}
}

const runsDir = () => path.join(mainRoot(), '.scratch/chart-oracle/runs')

/**
 * The command a shard runner executes from the glaze main checkout on its machine: a reused
 * worktree at .agents/worktrees/oracle-runner,
 * detached at `sha`, set up, checked, then the shard with --run.
 */
export function runnerCommand({ sha, index, count, weights, run }) {
	const w = weights ? ` --weights ${weights}` : ''
	const script = [
		'set -euo pipefail',
		// Before touching the runner worktree: a second run on this machine would corrupt the first.
		'if pgrep -f "[s]cripts/chart-oracle/run.mjs" >/dev/null; then echo "another chart oracle run is active on this machine" >&2; exit 4; fi',
		'git fetch -q origin',
		`git cat-file -e ${sha}^{commit}`,
		'W="$PWD/.agents/worktrees/oracle-runner"',
		'git worktree prune',
		// The previous run leaves its Storybook up; setup clears the caches it serves from.
		'if [ -e "$W/.git" ]; then (cd "$W" && bun run sb:stop) || true; else rm -rf "$W"; git worktree add -q --detach "$W" HEAD; fi',
		`git -C "$W" checkout -q --detach ${sha}`,
		'cd "$W"',
		'bun run worktree:setup',
		'if [ -n "$(git status --porcelain --untracked-files=normal)" ]; then echo "runner worktree $W is not clean:" >&2; git status --short >&2; exit 4; fi',
		'bun run chart:oracle:doctor --fix',
		`bun run chart:oracle --shard ${index}/${count}${w} --run ${run}`,
	].join('; ')
	return `bash -c '${script}'`
}

function printMerged(merged, compareFile) {
	for (const p of merged.problems) console.log(`PROBLEM ${p}`)
	for (const f of merged.failures)
		console.log(
			`FAIL ${f.case} ${f.theme}\n${f.reasons.map((r) => `  - ${r}`).join('\n')}`,
		)
	let diffs = []
	if (compareFile) {
		const serial = readSummary(compareFile)
		diffs = [
			...serialProblems(serial, merged.sha),
			...compareVerdicts(serial.results ?? [], merged.results),
		]
		for (const d of diffs) console.log(`VERDICT-DIFF ${d}`)
		if (!diffs.length) console.log(`verdicts match ${compareFile}`)
	}
	if (merged.problems.length === 0) writeDurations(merged.results)
	const green = merged.ok && diffs.length === 0
	console.log(
		`${green ? 'GREEN' : 'RED'} sha=${merged.sha} plan=${merged.plan} passed=${merged.passed} failed=${merged.failed} problems=${merged.problems.length} verdict-diffs=${diffs.length} wall=${Math.round(merged.wallMs / 60000)}min`,
	)
	return green ? 0 : 1
}

const USAGE =
	'usage: shard.mjs dispatch <n> [--sha <sha>] | collect <run-id> [--sha <sha>] [--compare <serial>] | drop <run-id> | merge <summary...> [--sha <sha>] [--compare <serial>]'

function cli(argv) {
	const [cmd, ...rest] = argv
	const { values, positionals } = parseArgs({
		args: rest,
		allowPositionals: true,
		strict: true,
		options: { sha: { type: 'string' }, compare: { type: 'string' } },
	})
	if (values.sha === '' || values.compare === '') {
		console.error(USAGE)
		return 2
	}
	const cwd = path.resolve(import.meta.dirname, '../..')
	if (cmd === 'dispatch') {
		const count = Number(positionals[0])
		if (!Number.isInteger(count) || count < 1) {
			console.error(USAGE)
			return 2
		}
		const sha = git(
			['rev-parse', '--verify', `${values.sha ?? 'HEAD'}^{commit}`],
			{ cwd },
		)
		git(['fetch', '-q', 'origin'], { cwd })
		if (
			!git(['for-each-ref', '--contains', sha, 'refs/remotes/origin/'], { cwd })
		) {
			console.error(`${sha} is on no origin branch: push it first`)
			return 2
		}
		const file = durationsFile()
		const weights = existsSync(file)
			? encodeWeights(JSON.parse(readFileSync(file, 'utf8')))
			: null
		if (!weights)
			console.error(`no ${file}: shards split in case order (round-robin)`)
		const run = `${sha.slice(0, 8)}-${Date.now().toString(36)}`
		mkdirSync(runsDir(), { recursive: true })
		writeFileSync(
			path.join(runsDir(), `${run}.json`),
			`${JSON.stringify({ run, sha, count, created: new Date().toISOString() }, null, '\t')}\n`,
		)
		console.log(`run ${run} at ${sha}, ${count} shards`)
		console.log(`collect with: bun run chart:oracle:shard collect ${run}\n`)
		for (let i = 1; i <= count; i++) {
			console.log(
				`# shard ${i}/${count}: run from the glaze main checkout on one mini`,
			)
			console.log(runnerCommand({ sha, index: i, count, weights, run }))
		}
		return 0
	}
	if (cmd === 'collect' || cmd === 'drop') {
		const run = positionals[0]
		if (!run || positionals.length !== 1 || !RUN_ID.test(run)) {
			console.error(USAGE)
			return 2
		}
		const fetched = fetchSummaries(run, { cwd })
		if (cmd === 'drop') {
			dropRun(
				fetched.map((f) => f.ref),
				{ cwd },
			)
			console.log(`dropped ${fetched.length} ref(s) of run ${run}`)
			return 0
		}
		const runFile = path.join(runsDir(), `${run}.json`)
		const meta = existsSync(runFile)
			? JSON.parse(readFileSync(runFile, 'utf8'))
			: null
		const sha = values.sha ?? meta?.sha
		if (!sha) {
			console.error(`no ${runFile} (dispatched elsewhere?): pass --sha <sha>`)
			return 2
		}
		const merged = mergeSummaries(
			fetched.map((f) => f.summary),
			{ sha, run, count: meta?.count },
		)
		if (meta && fetched.length < meta.count)
			console.log(`${fetched.length} of ${meta.count} shards published so far`)
		// Read --compare before consuming the run, so a bad path can be fixed and collect rerun.
		const code = printMerged(merged, values.compare)
		// A run is consumed once it is structurally complete (green or with failing pairs); an
		// incomplete one stays for the next collect, an abandoned one goes with `drop`.
		if (merged.problems.length === 0)
			dropRun(
				fetched.map((f) => f.ref),
				{ cwd },
			)
		return code
	}
	if (cmd === 'merge') {
		if (positionals.length === 0) {
			console.error(USAGE)
			return 2
		}
		return printMerged(
			mergeSummaries(positionals.map(readSummary), { sha: values.sha }),
			values.compare,
		)
	}
	console.error(USAGE)
	return 2
}

if (import.meta.main) process.exit(cli(process.argv.slice(2)))
