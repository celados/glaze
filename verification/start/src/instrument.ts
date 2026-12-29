import { configureServerErrors } from '@solidjs/web'

// Every failure Solid
// handles during a server render prints one `{"solid":…}` line, which the
// check fails on.
configureServerErrors({
	onError(error, { kind, handling, ownerPath }) {
		console.error(
			JSON.stringify({
				solid: `${kind}/${handling}`,
				thrownIn: ownerPath?.join(' › '),
				error: String(error),
			}),
		)
	},
})
