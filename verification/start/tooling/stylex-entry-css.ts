// Pinning only the client build is not enough: in the SSR build
// StyleX falls back to the first CSS asset. When that is a lazy route's CSS,
// StyleX re-hashes it and rewrites every string in the server bundle naming its
// old file, including the client manifest embedded there (the route's client
// CSS has the same pre-append content, so the same name). The SSR page then
// links a stylesheet the client build never emitted. Here each build names its
// own entry (`entries`, per environment): the client entry chunk and the SSR
// handler, a dynamic entry whose CSS is the Document's; the build fails in
// either environment when its target matched nothing.
import type { Plugin } from 'vite-plus'

/**
 * Pins StyleX's built stylesheet to each build's entry CSS.
 *
 * `@stylexjs/unplugin` appends every app's whole StyleX sheet to one CSS asset
 * at `generateBundle`: the one `cssInjectionTarget` picks, else an `index` or
 * `style` file, else the bundle's first CSS asset. A Start build has neither
 * name, so the first lazy route that imports a stylesheet takes the sheet and
 * every other page renders unstyled; a
 * target that matches nothing falls back the same way, silently.
 *
 * `entries` names, per Vite environment, the chunk every page loads: not just
 * any build input (Solid Start's client build makes each route an entry too).
 * `target` matches the CSS that chunk imports, read from the bundle before
 * StyleX runs; `plugin` reads it and fails a named build when StyleX asked for
 * a target and none matched.
 *
 * ```ts
 * const entryCss = stylexEntryCss({
 * 	client: 'virtual_solid-ssr-entry-client',
 * 	ssr: 'virtual_solid-ssr-handler-impl',
 * })
 * plugins: [
 * 	stylex.vite({ ...options, cssInjectionTarget: entryCss.target }),
 * 	entryCss.plugin,
 * ]
 * ```
 */
export function stylexEntryCss(entries: Record<string, string>): {
	target: (fileName: string) => boolean
	plugin: Plugin
} {
	let entryCss = new Set<string>()
	let asked = false
	let hit = false
	return {
		target(fileName) {
			asked = true
			const match = entryCss.has(fileName)
			hit ||= match
			return match
		},
		plugin: {
			name: 'delta:stylex-entry-css',
			generateBundle: {
				order: 'pre',
				handler(_options, bundle) {
					const entry = entries[this.environment.name]
					entryCss = new Set(
						Object.values(bundle).flatMap((chunk) =>
							chunk.type === 'chunk' &&
							(chunk.isEntry || chunk.isDynamicEntry) &&
							chunk.name === entry
								? [...(chunk.viteMetadata?.importedCss ?? [])]
								: [],
						),
					)
					asked = false
					hit = false
				},
			},
			writeBundle() {
				const entry = entries[this.environment.name]
				if (!entry || !asked || hit) return
				this.error(
					`StyleX found no entry CSS to append its sheet to in the ${this.environment.name} build (${entry} imports ${
						[...entryCss].join(', ') || 'no CSS'
					}), so it went to the first CSS asset: pages without that chunk are unstyled, or link a sheet the client never emitted. Name the entry chunk, and import a stylesheet from it (tooling/stylex-entry-css.ts).`,
				)
			},
		},
	}
}
