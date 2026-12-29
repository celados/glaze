// CLI for this worktree's Storybook dev server (scripts/storybook-server.mjs).
//   bun run sb:ensure   reuse the running server or start it; waits until ready.
//                       Fails (with the owner's path) when the port is held by
//                       another worktree's server.
//   bun run sb:status   one line with the server's identity; exit 1 when down
//                       or not this worktree's
//   bun run sb:stop     stop the server this tool recorded (never by name)
import path from 'node:path'

import {
	ensureStorybook,
	logFile,
	stopStorybook,
	storybookStatus,
} from './storybook-server.mjs'

const [command = 'ensure'] = process.argv.slice(2)
try {
	if (command === 'ensure') {
		const r = await ensureStorybook()
		console.log(
			`storybook ${r.started ? 'started' : 'reused'} ${r.url}${r.pid ? ` pid ${r.pid}` : ''} log ${path.relative(process.cwd(), logFile)}`,
		)
	} else if (command === 'status') {
		const s = await storybookStatus()
		const who = s.identity
			? ` worktree ${s.identity.worktree} (${s.identity.mode}, pid ${s.identity.pid})`
			: ''
		console.log(
			`storybook ${s.up ? 'up' : 'down'} ${s.url}${who}${s.up && !s.mine ? ' NOT THIS WORKTREE' : ''}`,
		)
		process.exit(s.up && s.mine ? 0 : 1)
	} else if (command === 'stop') {
		console.log(`storybook ${await stopStorybook()}`)
	} else {
		console.error('usage: sb.mjs ensure|status|stop')
		process.exit(2)
	}
} catch (error) {
	console.error(error.message)
	process.exit(1)
}
