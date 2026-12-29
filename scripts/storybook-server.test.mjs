// Lifecycle rules of scripts/storybook-server.mjs against a simulated machine:
// processes, ports and each worktree's state/lock files are in memory, the clock
// is virtual, so the races are deterministic and nothing real is spawned.
import assert from 'node:assert/strict'
import test from 'node:test'

import { createLifecycle } from './storybook-server.mjs'

const PORT = 12340
const BOOT_MS = 1500

function machine() {
	const m = {
		t: 0,
		nextPid: 100,
		procs: new Map(), // pid -> { startedAt, alive, port? }
		servers: new Map(), // port -> { identity, pid, readyAt }
		spawns: [],
	}
	m.startedAt = (pid) =>
		m.procs.get(pid)?.alive ? m.procs.get(pid).startedAt : ''
	m.addProc = () => {
		const pid = m.nextPid++
		m.procs.set(pid, { alive: true, startedAt: `boot@${m.t}#${pid}` })
		return pid
	}
	m.kill = (pid) => {
		const proc = m.procs.get(pid)
		if (proc) proc.alive = false
		for (const [port, s] of m.servers) if (s.pid === pid) m.servers.delete(port)
	}
	/** A server some other worktree (or tool) already runs on a port. */
	m.occupy = (port, identity, { index = true } = {}) => {
		const pid = m.addProc()
		m.servers.set(port, {
			pid,
			readyAt: index ? 0 : Infinity,
			identity: identity && { nonce: null, pid, mode: 'dev', ...identity },
		})
		return pid
	}
	return m
}

/** One worktree's view: its own files (`fs`), the shared machine. */
function worktree(
	m,
	root,
	{ fs = { lock: undefined, lockAt: 0, state: undefined }, port = PORT } = {},
) {
	const self = { pid: m.addProc() }
	self.startedAt = m.startedAt(self.pid)
	return {
		fs,
		deps: {
			root,
			port,
			log: `${root}/.scratch/sb/storybook.log`,
			now: () => m.t,
			sleep: async (ms) => {
				m.t += ms
				await new Promise((resolve) => setImmediate(resolve))
			},
			nonce: (() => {
				let n = 0
				return () => `nonce-${root.replaceAll('/', '')}-${++n}-${m.t}`
			})(),
			self,
			startedAt: m.startedAt,
			spawn(p, nonce) {
				const pid = m.addProc()
				m.spawns.push({ root, pid, port: p, nonce })
				if (m.servers.has(p)) m.kill(pid) // --exact-port: the bind fails, the process exits
				else
					m.servers.set(p, {
						pid,
						bindAt: m.t + BOOT_MS / 2,
						readyAt: m.t + BOOT_MS,
						identity: { worktree: root, mode: 'dev', nonce, pid },
					})
				return pid
			},
			signalGroup: (pid) => m.kill(pid),
			groupAlive: (pid) => Boolean(m.procs.get(pid)?.alive),
			async probe(p) {
				const s = m.servers.get(p)
				// Vite binds the port part-way through its start-up.
				if (!s || m.t < (s.bindAt ?? 0)) return { indexOk: false }
				return { identity: s.identity, indexOk: m.t >= s.readyAt }
			},
			state: {
				read: () => (fs.state ? structuredClone(fs.state) : undefined),
				write: (s) => {
					fs.state = structuredClone(s)
				},
				remove: () => {
					fs.state = undefined
				},
			},
			lock: {
				create(content) {
					if (fs.lock !== undefined) return false
					fs.lock = content
					fs.lockAt = m.t
					return true
				},
				read: () => fs.lock,
				ageMs: () => m.t - fs.lockAt,
				takeOver(seen) {
					if (fs.lock === seen) fs.lock = undefined
				},
				remove() {
					fs.lock = undefined
				},
			},
		},
	}
}

const A = '/work/glaze-a'
const B = '/work/glaze-b'

test('two concurrent ensures spawn once and agree on the server', async () => {
	const m = machine()
	const { deps } = worktree(m, A)
	const first = createLifecycle(deps)
	const second = createLifecycle({
		...deps,
		self: { pid: m.addProc(), startedAt: '' },
	})
	const [r1, r2] = await Promise.all([first.ensure(), second.ensure()])
	assert.equal(m.spawns.length, 1)
	assert.equal(r1.pid, r2.pid)
	assert.deepEqual([r1.started, r2.started].sort(), [false, true])
})

test('the lock holder re-reads state before spawning', async () => {
	// A launch recorded between the unlocked check and the lock is honoured.
	const m = machine()
	const { deps, fs } = worktree(m, A)
	const pid = m.addProc()
	m.servers.set(PORT, {
		pid,
		readyAt: 0,
		identity: { worktree: A, mode: 'dev', nonce: 'n1', pid },
	})
	fs.state = {
		pid,
		port: PORT,
		startedAt: m.startedAt(pid),
		nonce: 'n1',
		worktree: A,
	}
	const r = await createLifecycle(deps).ensure()
	assert.equal(m.spawns.length, 0)
	assert.equal(r.pid, pid)
})

test('a server of another worktree on the port is refused with its path', async () => {
	const m = machine()
	m.occupy(PORT, { worktree: B })
	const { deps, fs } = worktree(m, A)
	await assert.rejects(
		createLifecycle(deps).ensure(),
		(e) => e.message.includes(`worktree ${B}`) && e.message.includes(A),
	)
	assert.equal(m.spawns.length, 0)
	assert.equal(fs.state, undefined)
})

test('a server without identity on the port is refused', async () => {
	const m = machine()
	m.occupy(PORT, undefined)
	const { deps } = worktree(m, A)
	await assert.rejects(createLifecycle(deps).ensure(), /not a glaze Storybook/)
	assert.equal(m.spawns.length, 0)
})

test('a static-mode server of this worktree is not a dev server', async () => {
	const m = machine()
	m.occupy(PORT, { worktree: A, mode: 'static' })
	const { deps } = worktree(m, A)
	await assert.rejects(createLifecycle(deps).ensure(), /static/)
})

test('an untracked server that identifies as this worktree is reused', async () => {
	const m = machine()
	const pid = m.occupy(PORT, { worktree: A })
	const { deps } = worktree(m, A)
	const r = await createLifecycle(deps).ensure()
	assert.deepEqual([r.started, r.pid, m.spawns.length], [false, pid, 0])
})

test('two worktrees on one port: the second ensure fails, the first keeps its server', async () => {
	const m = machine()
	const a = worktree(m, A)
	const b = worktree(m, B)
	const ra = await createLifecycle(a.deps).ensure()
	await assert.rejects(createLifecycle(b.deps).ensure(), (e) =>
		e.message.includes(`worktree ${A}`),
	)
	assert.equal(m.spawns.length, 1)
	assert.equal(m.procs.get(ra.pid).alive, true)
	assert.equal(b.fs.state, undefined)
})

test('a child that dies at once (port taken after the probe) is a failure, not a success', async () => {
	const m = machine()
	const { deps } = worktree(m, A)
	const probe = deps.probe
	deps.probe = async (p) => {
		const free = await probe(p) // looks free ...
		m.occupy(p, { worktree: B }) // ... and is taken before our spawn binds
		return free
	}
	await assert.rejects(createLifecycle(deps).ensure(), /exited early|held by/)
})

test('a live launch whose port now answers for someone else is a conflict', async () => {
	const m = machine()
	const { deps, fs } = worktree(m, A)
	const pid = m.addProc()
	fs.state = {
		pid,
		port: PORT,
		startedAt: m.startedAt(pid),
		nonce: 'mine',
		worktree: A,
	}
	m.occupy(PORT, { worktree: B, nonce: 'theirs' })
	await assert.rejects(createLifecycle(deps).ensure(), (e) =>
		e.message.includes(`worktree ${B}`),
	)
})

test('stop never deletes the record of a newer launch', async () => {
	const m = machine()
	const { deps, fs } = worktree(m, A)
	const life = createLifecycle(deps)
	await life.ensure()
	const newer = {
		pid: m.addProc(),
		port: PORT,
		startedAt: 'x',
		nonce: 'newer',
		worktree: A,
	}
	const signal = deps.signalGroup
	deps.signalGroup = (pid, sig) => {
		signal(pid, sig)
		fs.state = newer // a newer generation recorded itself while the old one was dying
	}
	await life.stop()
	assert.deepEqual(fs.state, newer)
})

test('stop and ensure interleaved never leave a record without its server', async () => {
	for (const delay of [0, 1, 2, 3, 5]) {
		const m = machine()
		const { deps, fs } = worktree(m, A)
		await createLifecycle(deps).ensure()
		const stopper = createLifecycle({
			...deps,
			self: { pid: m.addProc(), startedAt: '' },
		})
		const ensurer = createLifecycle(deps)
		const stopping = stopper.stop()
		for (let i = 0; i < delay; i++)
			await new Promise((resolve) => setImmediate(resolve))
		await Promise.allSettled([stopping, ensurer.ensure()])
		const running = m.servers.get(PORT)
		if (fs.state) {
			assert.ok(running, `delay ${delay}: record but no server`)
			assert.equal(
				running.identity.nonce,
				fs.state.nonce,
				`delay ${delay}: record names another launch`,
			)
		} else {
			assert.equal(running, undefined, `delay ${delay}: server without record`)
		}
	}
})

test('a lock held by a dead process is reclaimed', async () => {
	const m = machine()
	const { deps, fs } = worktree(m, A)
	const dead = m.addProc()
	fs.lock = JSON.stringify({ pid: dead, startedAt: m.startedAt(dead) })
	m.kill(dead)
	const r = await createLifecycle(deps).ensure()
	assert.equal(r.started, true)
})

test('a lock whose pid was reused by another process is reclaimed', async () => {
	const m = machine()
	const { deps, fs } = worktree(m, A)
	const reused = m.addProc()
	fs.lock = JSON.stringify({ pid: reused, startedAt: 'a long time ago' })
	const r = await createLifecycle(deps).ensure()
	assert.equal(r.started, true)
})

test('a lock held by a live process is never stolen, however old', async () => {
	const m = machine()
	const { deps, fs } = worktree(m, A)
	const holder = m.addProc()
	const owner = JSON.stringify({ pid: holder, startedAt: m.startedAt(holder) })
	fs.lock = owner
	m.t += 3_600_000
	await assert.rejects(
		createLifecycle(deps).ensure({ timeoutMs: 20_000 }),
		/lifecycle lock/,
	)
	assert.equal(fs.lock, owner)
	assert.equal(m.spawns.length, 0)
})

test('an unparseable lock is reclaimed only after it has aged', async () => {
	const m = machine()
	const { deps, fs } = worktree(m, A)
	fs.lock = ''
	fs.lockAt = m.t
	const r = await createLifecycle(deps).ensure({ timeoutMs: 60_000 })
	assert.equal(r.started, true)
	assert.ok(m.t >= 10_000, 'waited out the grace period first')
})
