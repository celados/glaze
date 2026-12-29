// Server lifecycle for render comparisons.
//
// Every server a comparison needs is started here and nowhere else. Each one
// runs in its own process group (`detached`), its PID is recorded, and it is
// stopped by that PID: SIGTERM to the group, SIGKILL after a grace period.
// `withServers` guarantees the stop on success, failure, an exception and
// SIGINT/SIGTERM/SIGHUP; a last `exit` hook kills anything still alive
// synchronously. Nothing is ever matched by name (`pkill -f` is not used), and
// nothing outlives the command that started it. SIGKILL of the parent itself
// cannot be intercepted by any process; the logged PIDs identify what to stop.
import { spawn } from 'node:child_process'
import { closeSync, mkdirSync, openSync } from 'node:fs'
import { createServer } from 'node:net'
import path from 'node:path'

/** Ask the OS for a free loopback port. */
export function freePort() {
	return new Promise((resolve, reject) => {
		const probe = createServer()
		probe.unref()
		probe.once('error', reject)
		probe.listen(0, '127.0.0.1', () => {
			const { port } = probe.address()
			probe.close(() => resolve(port))
		})
	})
}

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

function alive(pid) {
	try {
		process.kill(-pid, 0)
		return true
	} catch {
		return false
	}
}

async function waitReady(url, child, timeoutMs) {
	const deadline = Date.now() + timeoutMs
	for (;;) {
		if (child.exitCode !== null)
			throw new Error(`server exited early (code ${child.exitCode})`)
		try {
			const response = await fetch(url, { signal: AbortSignal.timeout(2000) })
			if (response.status < 500) return
		} catch {}
		if (Date.now() > deadline)
			throw new Error(`not ready after ${timeoutMs / 1000}s: ${url}`)
		await sleep(250)
	}
}

/**
 * A set of servers that are stopped together. Prefer `withServers`; call
 * `stopAll` yourself only when you own the surrounding try/finally.
 */
export function createServers({ logDir }) {
	const running = new Map()
	mkdirSync(logDir, { recursive: true })
	return {
		running,
		/**
		 * @param {{
		 * 	name: string
		 * 	command: string
		 * 	args: string[]
		 * 	cwd: string
		 * 	env?: Record<string, string>
		 * 	url: string
		 * 	timeoutMs?: number
		 * }} spec
		 */
		async start(spec) {
			const logFile = path.join(logDir, `${spec.name}.log`)
			const fd = openSync(logFile, 'w')
			const child = spawn(spec.command, spec.args, {
				cwd: spec.cwd,
				env: { ...process.env, ...spec.env },
				stdio: ['ignore', fd, fd],
				detached: true,
			})
			closeSync(fd)
			child.unref()
			child.on('error', () => {})
			running.set(spec.name, { pid: child.pid, child })
			console.log(`server ${spec.name}: pid ${child.pid} ${spec.url}`)
			try {
				await waitReady(spec.url, child, spec.timeoutMs ?? 120_000)
			} catch (error) {
				throw new Error(`${spec.name}: ${error.message} (log: ${logFile})`, {
					cause: error,
				})
			}
		},
		async stopAll() {
			const entries = [...running.entries()]
			running.clear()
			for (const [, { pid }] of entries)
				try {
					process.kill(-pid, 'SIGTERM')
				} catch {}
			const deadline = Date.now() + 5000
			while (Date.now() < deadline && entries.some(([, e]) => alive(e.pid)))
				await sleep(100)
			for (const [name, { pid }] of entries)
				if (alive(pid)) {
					try {
						process.kill(-pid, 'SIGKILL')
					} catch {}
					console.log(`server ${name}: pid ${pid} needed SIGKILL`)
				} else console.log(`server ${name}: pid ${pid} stopped`)
		},
		killAllSync() {
			for (const [, { pid }] of running)
				try {
					process.kill(-pid, 'SIGKILL')
				} catch {}
			running.clear()
		},
	}
}

/**
 * Run `body(servers)` and stop every started server afterwards, whatever
 * happens. Signals stop the servers and then exit with the conventional code.
 */
export async function withServers(options, body) {
	const servers = createServers(options)
	const signals = { SIGINT: 130, SIGTERM: 143, SIGHUP: 129 }
	const handlers = Object.entries(signals).map(([signal, code]) => {
		const handler = () => {
			servers.stopAll().finally(() => process.exit(code))
		}
		process.once(signal, handler)
		return [signal, handler]
	})
	const onExit = () => servers.killAllSync()
	process.on('exit', onExit)
	try {
		return await body(servers)
	} finally {
		await servers.stopAll()
		for (const [signal, handler] of handlers) process.off(signal, handler)
		process.off('exit', onExit)
	}
}
