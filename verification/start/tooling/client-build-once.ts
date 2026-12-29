import type { Plugin } from 'vite-plus'

/**
 * Builds the client environment once in a Solid + Cloudflare build.
 *
 * `@solidjs/vite-plugin` builds the client first (the SSR build embeds its
 * manifest) and the Cloudflare orchestrator then calls `builder.build(client)`
 * again after the Worker, without asking whether it is built. The second pass
 * chunks differently (the Worker build has discovered the server modules by
 * then) and writes a second hashed `assets/` set that no page references plus
 * an `assets/.vite/manifest.json` that no longer describes the embedded one.
 * Anything measuring `assets/` then measures the wrong build, and the deploy
 * ships dead bytes. Skipping the repeat leaves the output to be exactly what
 * the SSR bundle references.
 * docs/adr/2026-10-22-loading-budget-measures-the-html.md
 */
export function clientBuildOnce(): Plugin {
	return {
		name: 'delta:client-build-once',
		apply: 'build',
		buildApp: {
			order: 'pre',
			async handler(builder) {
				const build = builder.build.bind(builder)
				builder.build = (environment) =>
					environment.name === 'client' && environment.isBuilt
						? Promise.resolve([])
						: build(environment)
			},
		},
	}
}
