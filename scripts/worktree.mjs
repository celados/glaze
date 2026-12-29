// Identity of the checkout this code runs from. Parallel git worktrees of one
// repository share the machine (ports, ~/.cache), so anything a worktree starts
// or stores outside its own directory is keyed by this.
import { createHash } from 'node:crypto'
import { realpathSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

/** Real path of this worktree (symlink aliases resolve to one identity). */
export const worktreeRoot = realpathSync(
	fileURLToPath(new URL('../', import.meta.url)),
)

/** Short stable hash of the worktree path, for directory names. */
export const worktreeId = createHash('sha256')
	.update(worktreeRoot)
	.digest('hex')
	.slice(0, 8)

/**
 * One slot per local server a worktree can run; the slot is the port's low
 * digits.
 */
export const portSlots = {
	storybook: 0,
	storybookStatic: 1,
	ssrHydration: 6,
	ssrHydrationHmr: 7,
}

/**
 * Loopback port derived from the worktree: 12000 + 20 * (hash % 1000) + slot,
 * so every (worktree, server) pair has its own port, stable across runs and
 * across the processes Playwright spawns (workers re-evaluate the config). Two
 * worktrees can still hash to the same block (1 in 1000); servers start with
 * strict ports. A server already up on the port is reused only when its
 * identity (`/__glaze-sb.json`) names this worktree; otherwise `sb:ensure` fails
 * naming the owner (scripts/storybook-server.mjs).
 *
 * @param {keyof typeof portSlots} slot
 */
export function worktreePort(slot) {
	const block = Number.parseInt(worktreeId.slice(0, 8), 16) % 1000
	return 12000 + block * 20 + portSlots[slot]
}
