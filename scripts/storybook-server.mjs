// The Storybook dev server of this worktree, started once and reused.
//
// `playwright test` used to start a cold `storybook dev` per run and kill it at
// the end (30 s of Vite start-up per command, and agents `pkill`ed leftovers).
// Now one server per worktree is started in the background and recorded in
// `.scratch/sb/state.json` (pid, port, process start time, launch nonce);
// `ensure` reuses it, `stop` ends only that recorded process group. Nothing is
// matched by name.
//
// Identity: the server answers `/__glaze-sb.json` (.storybook/vite.config.ts) with
// its worktree path, mode and the launch nonce `ensure` passed in
// GLAZE_SB_NONCE. Ports are derived from the worktree path hash (scripts/worktree.mjs),
// so two worktrees can collide; a server is reused only when its identity names
// this worktree, and a mismatch fails with the owner's path.
//
// Lifecycle: `ensure` (spawn phase) and `stop` share one lock (`lifecycle.lock`,
// holder = pid + process start time; a dead or reused holder is reclaimed). Under
// the lock the state is re-read before anything is spawned, and `stop` only
// deletes the record it killed.
//
// The CLI is scripts/sb.mjs (`bun run sb:ensure | sb:status | sb:stop`).
import { execFileSync, spawn } from 'node:child_process'
import { randomUUID } from 'node:crypto'
import {
	closeSync,
	linkSync,
	mkdirSync,
	openSync,
	readFileSync,
	renameSync,
	rmSync,
	statSync,
	writeFileSync,
} from 'node:fs'
import path from 'node:path'

import { worktreePort, worktreeRoot } from './worktree.mjs'

const dir = path.join(worktreeRoot, '.scratch', 'sb')
const stateFile = path.join(dir, 'state.json')
const lockFile = path.join(dir, 'lifecycle.lock')
export const logFile = path.join(dir, 'storybook.log')
export const IDENTITY_PATH = '/__glaze-sb.json'

export const storybookPort = () =>
	Number(process.env.GLAZE_STORYBOOK_PORT ?? worktreePort('storybook'))

/**
 * One server per worktree serves both e2e (`iframe.html`) and a person (the
 * manager UI at `/`): a preview-only server made every link an agent handed a
 * person Not Found. `--exact-port` fails instead of drifting to another port.
 */
export const storybookDevCommand = (port) =>
	`bunx storybook dev --ci --exact-port --disable-telemetry --host 127.0.0.1 -p ${port}`

const LOCK_MTIME_GRACE_MS = 10_000

/**
 * The lifecycle over injected effects `d` (fs state and lock, network probe,
 * processes, clock), so the concurrency rules are testable without real servers.
 * `probe(port)` resolves `{ identity?, indexOk }`; the state is
 * `{ pid, port, startedAt, nonce, worktree }`; see `realDeps` for the effects.
 */
export function createLifecycle(d) {
	const url = `http://127.0.0.1:${d.port}`
	const live = (state) =>
		Boolean(state?.pid && state.startedAt) &&
		d.startedAt(state.pid) === state.startedAt
	const sameWorktree = (identity) =>
		identity?.worktree === d.root && identity.mode === 'dev'
	const holder = (probed) =>
		probed.identity
			? `worktree ${probed.identity.worktree} (${probed.identity.mode}, pid ${probed.identity.pid})`
			: `a server that is not a glaze Storybook (no ${IDENTITY_PATH})`
	const conflict = (probed) =>
		new Error(
			`port ${d.port} is held by ${holder(probed)}, not by this worktree (${d.root}). ` +
				`Stop that server from where it runs, or set GLAZE_STORYBOOK_PORT to a free port.`,
		)

	function lockStale(seen) {
		if (seen === undefined) return false
		let owner
		try {
			owner = JSON.parse(seen)
		} catch {
			// Created but not yet written, or torn: only age decides.
			return d.lock.ageMs() > LOCK_MTIME_GRACE_MS
		}
		return d.startedAt(owner.pid) !== owner.startedAt
	}

	async function withLock(deadline, fn) {
		const owner = JSON.stringify({
			pid: d.self.pid,
			startedAt: d.self.startedAt,
			token: d.nonce(),
		})
		while (!d.lock.create(owner)) {
			const seen = d.lock.read()
			if (lockStale(seen)) {
				d.lock.takeOver(seen)
				continue
			}
			if (d.now() > deadline)
				throw new Error(
					`timed out waiting for the Storybook lifecycle lock (held by ${seen ?? 'unknown'})`,
				)
			await d.sleep(100)
		}
		try {
			return await fn()
		} finally {
			// Never remove a lock someone else took over.
			if (d.lock.read() === owner) d.lock.remove()
		}
	}

	/** Resolve when the server on the port is the one we expect; throw if it is not. */
	async function waitReady(expected, deadline) {
		for (;;) {
			const probed = await d.probe(d.port)
			const { identity } = probed
			if (identity) {
				const mine = expected
					? identity.nonce === expected.nonce && live(expected)
					: sameWorktree(identity)
				if (!mine) throw conflict(probed)
				if (mine && probed.indexOk) return identity
			}
			if (expected && !live(expected))
				throw new Error(`storybook exited early (log: ${d.log})`)
			if (d.now() > deadline)
				throw new Error(`storybook not ready in time (log: ${d.log})`)
			await d.sleep(250)
		}
	}

	/** Reuse the running server or start it in the background; resolves when ready. */
	async function ensure({ timeoutMs = 180_000 } = {}) {
		const deadline = d.now() + timeoutMs
		const launched = await withLock(deadline, async () => {
			// Re-read under the lock: another ensure may have won the race.
			const recorded = d.state.read()
			if (live(recorded)) {
				if (recorded.port !== d.port)
					throw new Error(
						`this worktree's Storybook already runs on port ${recorded.port}; ` +
							`run sb:stop before using port ${d.port}`,
					)
				return { state: recorded, started: false }
			}
			const probed = await d.probe(d.port)
			if (probed.identity || probed.indexOk) {
				if (!sameWorktree(probed.identity)) throw conflict(probed)
				return { state: undefined, started: false }
			}
			const nonce = d.nonce()
			const pid = d.spawn(d.port, nonce)
			const next = {
				pid,
				port: d.port,
				startedAt: d.startedAt(pid),
				nonce,
				worktree: d.root,
			}
			d.state.write(next)
			return { state: next, started: true }
		})
		// Readiness is awaited outside the lock so `stop` is never blocked by a cold start.
		const identity = await waitReady(launched.state, deadline)
		return {
			url,
			pid: launched.state?.pid ?? identity.pid,
			started: launched.started,
		}
	}

	/** Stop the recorded server (SIGTERM to its group, SIGKILL after 5 s). */
	async function stop() {
		return withLock(d.now() + 30_000, async () => {
			const state = d.state.read()
			if (!state) return 'not running (no record)'
			// Only ever delete the record that was killed (never a newer generation's).
			const forget = () => {
				const current = d.state.read()
				if (current?.nonce === state.nonce && current.pid === state.pid)
					d.state.remove()
			}
			if (!live(state)) {
				forget()
				return 'not running (stale record removed)'
			}
			try {
				d.signalGroup(state.pid, 'SIGTERM')
			} catch {}
			const until = d.now() + 5000
			while (d.now() < until && d.groupAlive(state.pid)) await d.sleep(100)
			let how = 'stopped'
			if (d.groupAlive(state.pid)) {
				try {
					d.signalGroup(state.pid, 'SIGKILL')
				} catch {}
				how = 'stopped (SIGKILL)'
			}
			forget()
			return `${how} pid ${state.pid}`
		})
	}

	/** What answers on the port and whether it is this worktree's. */
	async function status() {
		const probed = await d.probe(d.port)
		const state = d.state.read()
		return {
			url,
			port: d.port,
			up: probed.indexOk || Boolean(probed.identity),
			identity: probed.identity,
			mine: sameWorktree(probed.identity),
			pid: live(state) ? state.pid : undefined,
		}
	}

	return { ensure, stop, status }
}

/** Start time of a PID as `ps` prints it; guards against PID reuse. */
function startedAt(pid) {
	try {
		return execFileSync('ps', ['-o', 'lstart=', '-p', String(pid)], {
			encoding: 'utf8',
		}).trim()
	} catch {
		return ''
	}
}

async function fetchJson(url) {
	try {
		const response = await fetch(url, { signal: AbortSignal.timeout(2000) })
		return response.ok ? await response.json() : undefined
	} catch {
		return undefined
	}
}

const realDeps = (port) => ({
	root: worktreeRoot,
	port,
	log: logFile,
	now: Date.now,
	sleep: (ms) => new Promise((resolve) => setTimeout(resolve, ms)),
	nonce: randomUUID,
	self: { pid: process.pid, startedAt: startedAt(process.pid) },
	startedAt,
	spawn(port, nonce) {
		mkdirSync(dir, { recursive: true })
		const out = openSync(logFile, 'w')
		const child = spawn(storybookDevCommand(port), {
			shell: true,
			cwd: worktreeRoot,
			stdio: ['ignore', out, out],
			detached: true,
			env: { ...process.env, GLAZE_SB_NONCE: nonce },
		})
		closeSync(out)
		child.unref()
		return child.pid
	},
	signalGroup: (pid, signal) => process.kill(-pid, signal),
	groupAlive(pid) {
		try {
			process.kill(-pid, 0)
			return true
		} catch {
			return false
		}
	},
	async probe(port) {
		const origin = `http://127.0.0.1:${port}`
		const [identity, index] = await Promise.all([
			fetchJson(`${origin}${IDENTITY_PATH}`),
			fetchJson(`${origin}/index.json`),
		])
		return { identity, indexOk: index !== undefined }
	},
	state: {
		read() {
			try {
				return JSON.parse(readFileSync(stateFile, 'utf8'))
			} catch {
				return undefined
			}
		},
		write: (s) => {
			mkdirSync(dir, { recursive: true })
			writeFileSync(stateFile, JSON.stringify(s))
		},
		remove: () => rmSync(stateFile, { force: true }),
	},
	lock: {
		create(content) {
			mkdirSync(dir, { recursive: true })
			try {
				const fd = openSync(lockFile, 'wx')
				writeFileSync(fd, content)
				closeSync(fd)
				return true
			} catch {
				return false
			}
		},
		read() {
			try {
				return readFileSync(lockFile, 'utf8')
			} catch {
				return undefined
			}
		},
		ageMs() {
			try {
				return Date.now() - statSync(lockFile).mtimeMs
			} catch {
				return 0
			}
		},
		// rename is atomic: of two reclaimers only one moves the file; if what moved
		// is not the stale content (a live holder took the lock in between), put it back.
		takeOver(seen) {
			const aside = `${lockFile}.${process.pid}.stale`
			try {
				renameSync(lockFile, aside)
			} catch {
				return
			}
			try {
				if (readFileSync(aside, 'utf8') !== seen) linkSync(aside, lockFile)
			} catch {}
			rmSync(aside, { force: true })
		},
		remove: () => rmSync(lockFile, { force: true }),
	},
})

const lifecycle = () => createLifecycle(realDeps(storybookPort()))

export const ensureStorybook = (options) => lifecycle().ensure(options)
export const stopStorybook = () => lifecycle().stop()
export const storybookStatus = () => lifecycle().status()
