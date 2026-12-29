// Clear derived caches, install dependencies and install the e2e browser.
// Idempotent; safe in any checkout.
import { execFileSync } from 'node:child_process'
import { copyFileSync, existsSync, rmSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('../', import.meta.url))

// Derived state only. `.scratch/` stays: it holds reference snapshots that are
// slow to refetch.
const derived = [
	'node_modules/.vite',
	'node_modules/.vite-temp',
	'node_modules/.cache',
	'dist',
	'test-results',
	'playwright-report',
	'.wrangler',
]
for (const entry of derived) {
	const target = path.join(root, entry)
	if (!existsSync(target)) continue
	rmSync(target, { recursive: true, force: true })
	console.log(`removed ${entry}`)
}

// Notes of this machine's owner (gitignored), which AGENTS.md includes.
const mainRoot = path.dirname(
	path.resolve(
		root,
		execFileSync('git', ['rev-parse', '--git-common-dir'], {
			cwd: root,
			encoding: 'utf8',
		}).trim(),
	),
)
const notes = path.join(mainRoot, 'AGENTS.local.md')
if (existsSync(notes) && path.resolve(root) !== mainRoot)
	copyFileSync(notes, path.join(root, 'AGENTS.local.md'))

execFileSync('bun', ['install'], { cwd: root, stdio: 'inherit' })
// Playwright's Chrome for Testing, never the system Chrome: a headless branded
// Chrome shares its bundle id, so macOS hands it the Dock launch and the
// user's Chrome opens no window. Cached per Playwright version in
// ms-playwright and shared by every checkout; a no-op when already present.
execFileSync('bunx', ['playwright', 'install', '--no-shell', 'chromium'], {
	cwd: root,
	stdio: 'inherit',
})
console.log('worktree ready')
