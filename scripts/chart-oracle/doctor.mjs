// Preflight for a machine that runs the chart oracle (a shard runner, or a serial run).
// Each check names what is wrong and how to fix it; --fix applies the fixes that are safe to run
// unattended. Exit 1 while any check fails.
//
//   bun run chart:oracle:doctor [--fix]
import { execFileSync } from 'node:child_process'
import { existsSync, realpathSync } from 'node:fs'
import { homedir } from 'node:os'
import path from 'node:path'

import { worktreeRoot } from '../worktree.mjs'

const sh = (cmd, args, opts = {}) =>
	execFileSync(cmd, args, { encoding: 'utf8', stdio: 'pipe', ...opts }).trim()
const tryRun = (fn) => {
	try {
		return { ok: true, value: fn() }
	} catch (e) {
		return { ok: false, error: String(e?.message ?? e).split('\n')[0] }
	}
}

const mainRoot = path.dirname(
	path.resolve(
		worktreeRoot,
		sh('git', ['rev-parse', '--git-common-dir'], { cwd: worktreeRoot }),
	),
)
/** Written by showcase.mjs after a complete `pnpm install` of the reference showcase. */
export const SHOWCASE_INSTALLED = path.join(
	mainRoot,
	'.scratch/bklit-tanstack-charts-migration/showcase/node_modules/.oracle-install-ok',
)

/** Throws an actionable error unless `pnpm` can be spawned (the bun global shim cannot). */
export function assertPnpm() {
	const r = tryRun(() => sh('pnpm', ['--version'], { cwd: homedir() }))
	if (!r.ok)
		throw new Error(
			`pnpm cannot be spawned (${r.error}). The reference showcase installs with pnpm: ` +
				'`brew install pnpm` (a `bun add -g pnpm` shim fails with ENOEXEC; remove it with `bun remove -g pnpm`).',
		)
	return r.value
}

/** Oracle runs on this machine, other than this process and its ancestors (`bun run` may run it under `sh -c`). */
export function otherOracleRuns() {
	const mine = new Set()
	for (let pid = process.pid; pid > 1;) {
		mine.add(pid)
		const r = tryRun(() => Number(sh('ps', ['-o', 'ppid=', '-p', String(pid)])))
		if (!r.ok || !r.value) break
		pid = r.value
	}
	const r = tryRun(() => sh('pgrep', ['-f', 'scripts/chart-oracle/run.mjs']))
	return r.ok
		? r.value.split('\n').filter((pid) => pid && !mine.has(Number(pid)))
		: []
}

/** @returns {{ name: string, ok: boolean, detail: string, fix?: string, autofix?: () => void }[]} */
export function diagnose() {
	const checks = []
	const add = (name, ok, detail, fix, autofix) =>
		checks.push({ name, ok, detail, fix, autofix })

	const real = realpathSync(worktreeRoot)
	const allowed = [
		path.join(mainRoot, '.agents/worktrees/'),
		path.join(mainRoot, '.claude/worktrees/'),
	].map((p) => (existsSync(p) ? realpathSync(p) : p))
	add(
		'worktree',
		real !== realpathSync(mainRoot),
		real === realpathSync(mainRoot)
			? 'running in the main checkout'
			: allowed.some((p) => real.startsWith(p))
				? real
				: `${real} (outside the repository, accepted)`,
		'run the oracle from its own worktree: `git worktree add --detach .agents/worktrees/oracle-runner <sha>`',
	)

	add(
		'dependencies',
		existsSync(path.join(worktreeRoot, 'node_modules/@playwright/test')),
		'node_modules of this worktree',
		'`bun run worktree:setup`',
	)

	const pnpm = tryRun(assertPnpm)
	// The pnpm this process spawns: the same PATH lookup as execFileSync.
	const pnpmPath = Bun.which('pnpm')
	const shim = Boolean(pnpmPath?.startsWith(path.join(homedir(), '.bun/bin')))
	add(
		'pnpm',
		pnpm.ok && !shim,
		pnpm.ok ? `${pnpm.value} at ${pnpmPath}` : pnpm.error,
		'`bun remove -g pnpm; brew install pnpm`',
		() => {
			if (shim) sh('bun', ['remove', '-g', 'pnpm'], { stdio: 'inherit' })
			if (
				tryRun(assertPnpm).ok &&
				!Bun.which('pnpm')?.startsWith(path.join(homedir(), '.bun/bin'))
			)
				return
			sh('brew', ['install', 'pnpm'], {
				stdio: 'inherit',
				env: { ...process.env, HOMEBREW_NO_AUTO_UPDATE: '1' },
			})
		},
	)

	const deps = existsSync(
		path.join(worktreeRoot, 'node_modules/@playwright/test'),
	)
	const chromium = tryRun(() =>
		sh(
			'bun',
			[
				'-e',
				"console.log(require('@playwright/test').chromium.executablePath())",
			],
			{
				cwd: worktreeRoot,
			},
		),
	)
	add(
		'chromium',
		chromium.ok && existsSync(chromium.value),
		chromium.ok ? chromium.value : chromium.error,
		'`bunx playwright install --no-shell chromium` (after `bun run worktree:setup`)',
		// Only with this worktree's own Playwright: bunx would otherwise fetch an unpinned one.
		deps
			? () =>
					sh('bunx', ['playwright', 'install', '--no-shell', 'chromium'], {
						cwd: worktreeRoot,
						stdio: 'inherit',
					})
			: undefined,
	)

	add(
		'showcase',
		true,
		existsSync(SHOWCASE_INSTALLED)
			? 'reference showcase installed'
			: 'reference showcase not installed yet: the first run clones and installs it (a few minutes)',
	)

	const others = { ok: true, value: otherOracleRuns() }
	const busy = others.ok ? others.value : []
	add(
		'idle',
		busy.length === 0,
		busy.length
			? `another oracle run is active (pid ${busy.join(', ')})`
			: 'no other oracle run',
		'wait for it: two runs on one machine load it into `never settled`',
	)

	const remote = tryRun(() =>
		sh('git', ['ls-remote', '--exit-code', 'origin', 'HEAD'], {
			cwd: worktreeRoot,
		}),
	)
	add(
		'origin',
		remote.ok,
		remote.ok ? 'reachable' : remote.error,
		'check git credentials for origin',
	)
	return checks
}

if (import.meta.main) {
	const fix = process.argv.includes('--fix')
	let checks = diagnose()
	if (fix) {
		for (const c of checks.filter((c) => !c.ok && c.autofix)) {
			console.log(`fixing ${c.name}: ${c.fix}`)
			const r = tryRun(c.autofix)
			if (!r.ok) console.log(`  failed: ${r.error}`)
		}
		checks = diagnose()
	}
	for (const c of checks)
		console.log(
			`${c.ok ? 'ok  ' : 'FAIL'} ${c.name.padEnd(12)} ${c.detail}${c.ok || !c.fix ? '' : `\n     fix: ${c.fix}`}`,
		)
	process.exit(checks.every((c) => c.ok) ? 0 : 1)
}
