// The Effect UI reference side of the chart oracle (`Poggen/fluid-effect-ui`, MIT, pinned commit):
// clones shallowly into a per-worktree directory under the main checkout's `.scratch/`, verifies
// pin + patch byte-for-byte on EVERY run (failing loudly on any drift or dirty state), syncs the
// committed `verification/charts/oracle/effect-reference/` host, and serves it on its own
// per-worktree port (5210+, never touching the React showcase on :5200). Mirrors `showcase.mjs`.
import { execFileSync, spawn } from 'node:child_process'
import { createHash } from 'node:crypto'
import {
	existsSync,
	mkdirSync,
	openSync,
	readdirSync,
	readFileSync,
	rmSync,
	statSync,
	writeFileSync,
} from 'node:fs'
import path from 'node:path'

import { worktreeId, worktreeRoot } from '../worktree.mjs'
import { otherOracleRuns } from './doctor.mjs'

const REPO = 'https://github.com/Poggen/fluid-effect-ui.git'
const REF = 'faa9e205d13b313af0e99c2f727b5936ece1ed00'
const SPARKLINE_HOST_BLOB = '6f72a95c8a786ffd66483254dc6aed8fd2b90075'
const PATCHES = [
	{
		file: 'sparkline-dom-ownership.patch',
		paths: ['effect-ui/charts/sparkline.ts'],
	},
	{
		file: 'profit-loss-focus-sign.patch',
		paths: [
			'effect-ui/chart-core/cartesian/time-series-paint.ts',
			'effect-ui/charts/time-series.ts',
		],
	},
	{
		file: 'radial-controlled-selection.patch',
		paths: ['effect-ui/charts/radial-host.ts'],
	},
	{
		file: 'radial-legend-background.patch',
		paths: ['effect-ui/charts/legend.ts'],
	},
]

/** Deterministic per-worktree port in 5210..5409 (never :5200), overrideable via env. */
function derivePort(id) {
	let h = 0
	for (const ch of id) h = (h * 31 + ch.codePointAt(0)) % 200
	return 5210 + h
}

export const EFFECT_UI_ORACLE_PORT = Number(
	process.env.EFFECT_UI_ORACLE_PORT ?? derivePort(worktreeId),
)
export const effectUiUrl = `http://127.0.0.1:${EFFECT_UI_ORACLE_PORT}`

const mainRoot = path.dirname(
	path.resolve(
		worktreeRoot,
		execFileSync('git', ['rev-parse', '--git-common-dir'], {
			cwd: worktreeRoot,
			encoding: 'utf8',
		}).trim(),
	),
)
// Keyed per worktree so concurrent worktrees never share or mutate one clone's working tree.
const cloneDir = path.join(mainRoot, `.scratch/fluid-effect-ui-${worktreeId}`)
const hostRoot = path.join(cloneDir, 'oracle-host')
const refSrc = path.join(
	worktreeRoot,
	'verification/charts/oracle/effect-reference',
)
const fixturesSrc = path.join(
	worktreeRoot,
	'verification/charts/oracle/fixtures',
)
const patches = PATCHES.map((patch) => ({
	...patch,
	path: path.join(refSrc, 'patches', patch.file),
}))

/** URL of an Effect UI reference case for this worktree. */
export const effectUiRoute = (caseName) =>
	`${effectUiUrl}/${worktreeId}/?case=${encodeURIComponent(caseName)}`

const run = (cmd, args, cwd) =>
	execFileSync(cmd, args, { cwd, stdio: 'inherit' })

const gitOut = (args) =>
	execFileSync('git', args, { cwd: cloneDir, encoding: 'utf8' })

/** Normalize git diff output by stripping the volatile `index <hash>..<hash>` metadata line. */
function stripDiffIndex(diff) {
	return diff
		.replaceAll('\r\n', '\n')
		.split('\n')
		.filter((line) => !line.startsWith('index '))
		.join('\n')
		.trimEnd()
}

function ensureExclude() {
	const excludeFile = path.join(cloneDir, '.git/info/exclude')
	const existing = existsSync(excludeFile)
		? readFileSync(excludeFile, 'utf8')
		: ''
	if (!existing.includes('oracle-host/')) {
		writeFileSync(
			excludeFile,
			`${existing.trimEnd()}\noracle-host/\n`.replace(/^\n/, ''),
		)
	}
}

function ensureCloneAndVerify() {
	if (!existsSync(path.join(cloneDir, '.git'))) {
		mkdirSync(cloneDir, { recursive: true })
		run('git', ['init', '-q'], cloneDir)
		run('git', ['remote', 'add', 'origin', REPO], cloneDir)
		run('git', ['fetch', '-q', '--depth', '1', 'origin', REF], cloneDir)
		run('git', ['checkout', '-q', 'FETCH_HEAD'], cloneDir)
	}

	// (a) Pin verification: HEAD must match the exact pinned commit.
	const head = gitOut(['rev-parse', 'HEAD']).trim()
	if (head !== REF) {
		throw new Error(
			`effect-ui clone at ${cloneDir} is at ${head}, expected pinned commit ${REF}`,
		)
	}

	for (const patch of patches) {
		if (!existsSync(patch.path))
			throw new Error(
				`missing required effect-ui reference patch: ${patch.path}`,
			)
	}
	ensureExclude()
	// Fresh indexes verify every working byte, independently of assume-unchanged /
	// skip-worktree and stat-cache flags in the clone's index.
	const treeOf = (prepare) => {
		const index = path.join(
			cloneDir,
			'.git',
			`oracle-verify-${process.pid}.index`,
		)
		const env = { ...process.env, GIT_INDEX_FILE: index }
		const git = (args) =>
			execFileSync('git', args, { cwd: cloneDir, encoding: 'utf8', env })
		try {
			git(['read-tree', REF])
			prepare(git)
			return git(['write-tree']).trim()
		} finally {
			rmSync(index, { force: true })
		}
	}
	const prefixState = (count) => {
		const prefix = patches.slice(0, count)
		const tree = treeOf((git) => {
			for (const patch of prefix) git(['apply', '--cached', patch.path])
		})
		return {
			tree,
			status: [...new Set(prefix.flatMap((patch) => patch.paths))]
				.sort()
				.map((file) => ` M ${file}\n`)
				.join(''),
			diff: stripDiffIndex(gitOut(['diff', REF, tree])),
		}
	}
	const actualState = () => ({
		tree: treeOf((git) => git(['add', '-A', '--', '.'])),
		status: gitOut(['status', '--porcelain']),
		diff: stripDiffIndex(gitOut(['diff'])),
	})
	const same = (left, right) =>
		left.tree === right.tree &&
		left.status === right.status &&
		left.diff === right.diff
	// Only a pristine clone or an exact ordered prefix can be upgraded. Never
	// discard hand edits, staged changes, or unrelated files with git checkout.
	const states = patches.map((_, index) => prefixState(index + 1))
	states.unshift(prefixState(0))
	const current = actualState()
	const applied = states.findIndex((state) => same(current, state))
	if (applied === -1)
		throw new Error(
			`effect-ui clone at ${cloneDir} is not pristine or an exact committed patch prefix (refusing to overwrite):\n${current.status}`,
		)
	for (const patch of patches.slice(applied)) {
		run('git', ['apply', '--check', patch.path], cloneDir)
		run('git', ['apply', patch.path], cloneDir)
	}
	const expected = states.at(-1)
	if (!same(actualState(), expected))
		throw new Error(
			`effect-ui clone at ${cloneDir} differs from pinned commit + ordered patches (expected tree ${expected.tree})`,
		)
	// Explicit invariant retained in addition to the full-tree check.
	const hostBlob = gitOut([
		'hash-object',
		'effect-ui/charts/sparkline-host.ts',
	]).trim()
	if (hostBlob !== SPARKLINE_HOST_BLOB)
		throw new Error(
			`effect-ui sparkline-host.ts blob mismatch: got ${hostBlob}, expected ${SPARKLINE_HOST_BLOB}`,
		)

	if (!existsSync(path.join(cloneDir, 'node_modules'))) {
		run('bun', ['install'], cloneDir)
	}
}

/** Write `src` to `dest` only when bytes differ, avoiding spurious Vite watch/HMR glitches. */
function syncFile(src, dest) {
	const next = readFileSync(src)
	if (existsSync(dest) && readFileSync(dest).equals(next)) return
	writeFileSync(dest, next)
}

/** Syncs the committed Effect UI host and fixtures into this worktree's subfolder under `oracle-host/`. */
function sync() {
	mkdirSync(path.join(hostRoot, 'public/oracle'), { recursive: true })
	syncFile(
		path.join(refSrc, 'vite.config.ts'),
		path.join(hostRoot, 'vite.config.ts'),
	)
	syncFile(
		path.join(
			worktreeRoot,
			'node_modules/@fontsource-variable/inter/files/inter-latin-opsz-normal.woff2',
		),
		path.join(hostRoot, 'public/oracle/inter.woff2'),
	)
	const dest = path.join(hostRoot, worktreeId)
	mkdirSync(path.join(dest, 'fixtures'), { recursive: true })
	for (const file of ['index.html', 'main.ts', 'styles.css']) {
		syncFile(path.join(refSrc, file), path.join(dest, file))
	}
	for (const file of [
		'sparkline.ts',
		'guides.ts',
		'stat-and-profit.ts',
		'radial.ts',
		'radial-contract.ts',
	]) {
		syncFile(path.join(fixturesSrc, file), path.join(dest, 'fixtures', file))
	}
	const radialData = path.join(dest, 'fixtures/radial-data')
	mkdirSync(radialData, { recursive: true })
	for (const file of readdirSync(path.join(fixturesSrc, 'radial-data'))) {
		syncFile(
			path.join(fixturesSrc, 'radial-data', file),
			path.join(radialData, file),
		)
	}
}

async function up() {
	try {
		const res = await fetch(`${effectUiUrl}/${worktreeId}/`, {
			signal: AbortSignal.timeout(2000),
		})
		return res.status < 500
	} catch {
		return false
	}
}

const statePath = path.join(
	mainRoot,
	`.scratch/effect-ui-oracle-${worktreeId}.json`,
)

/** Digest of everything the served host is built from: pin, patch, committed host files, fixtures. */
function hostStamp() {
	const hash = createHash('sha256').update(REF)
	for (const dir of [refSrc, fixturesSrc])
		for (const file of readdirSync(dir, { recursive: true }).sort()) {
			const full = path.join(dir, String(file))
			if (statSync(full).isFile())
				hash.update(String(file)).update(readFileSync(full))
		}
	return hash.digest('hex')
}

function readState() {
	try {
		return JSON.parse(readFileSync(statePath, 'utf8'))
	} catch {
		return null
	}
}

const alive = (pid) => {
	try {
		process.kill(pid, 0)
		return true
	} catch {
		return false
	}
}

/**
 * Another worktree's recorded host on this worktree's port. The port is a 200-slot hash of the
 * worktree path, so two worktrees on one machine can share it (a reused runner worktree and an
 * old one whose host is still up).
 */
function foreignHost() {
	for (const f of readdirSync(path.join(mainRoot, '.scratch'))) {
		const m = /^effect-ui-oracle-([0-9a-f]{8})\.json$/.exec(f)
		if (!m || m[1] === worktreeId || derivePort(m[1]) !== EFFECT_UI_ORACLE_PORT)
			continue
		const pid = JSON.parse(
			readFileSync(path.join(mainRoot, '.scratch', f), 'utf8'),
		).pid
		if (pid && alive(pid))
			return { pid, file: path.join(mainRoot, '.scratch', f) }
	}
	return null
}

/** Clone, verify pin+patch byte-for-byte, install, sync and serve on this worktree's dedicated port. */
export async function ensureEffectUi() {
	ensureCloneAndVerify()
	sync()
	// A long-lived host keeps its first module graph and dep optimization: one started before the
	// reference host or fixtures changed can hang on the new cases. Reuse it only when it was started
	// from the same inputs; otherwise stop it (by the pid this script recorded) and start fresh.
	const stamp = hostStamp()
	const state = readState()
	if (await up()) {
		if (state?.stamp === stamp) return
		let pid = state?.pid
		if (!pid) {
			// Another worktree's idle host holds the port: no oracle run can be using it, so stop it.
			const other = foreignHost()
			if (!other || otherOracleRuns().length)
				throw new Error(
					other
						? `${effectUiUrl} is served by another worktree's host (pid ${other.pid}, ${other.file}) while an oracle run is active; wait for it, or set EFFECT_UI_ORACLE_PORT`
						: `${effectUiUrl} is served by a process this script did not record; stop it and re-run`,
				)
			console.log(
				`stopping another worktree's idle effect-ui host on ${effectUiUrl} (pid ${other.pid})`,
			)
			pid = other.pid
			rmSync(other.file, { force: true })
		}
		try {
			process.kill(pid)
		} catch {}
		for (let i = 0; i < 30 && (await up()); i++)
			await new Promise((r) => setTimeout(r, 500))
	}
	const log = path.join(
		mainRoot,
		`.scratch/effect-ui-oracle-${worktreeId}-dev.log`,
	)
	const child = spawn(
		'bun',
		[
			'./node_modules/.bin/vite',
			'--config',
			'oracle-host/vite.config.ts',
			'--host',
			'127.0.0.1',
			'--port',
			String(EFFECT_UI_ORACLE_PORT),
			'--strictPort',
		],
		{
			cwd: cloneDir,
			detached: true,
			env: {
				...process.env,
				EFFECT_UI_ORACLE_PORT: String(EFFECT_UI_ORACLE_PORT),
			},
			stdio: ['ignore', openSync(log, 'a'), openSync(log, 'a')],
		},
	)
	child.unref()
	writeFileSync(statePath, JSON.stringify({ pid: child.pid, stamp }))
	for (let i = 0; i < 60; i++) {
		if (await up()) return
		await new Promise((r) => setTimeout(r, 1000))
	}
	throw new Error(
		`effect-ui oracle host did not start on ${effectUiUrl}; see ${log}`,
	)
}
