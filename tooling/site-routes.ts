/**
 * `bun tooling/site-routes.ts` (before `typecheck`, tooling/tasks.ts): writes
 * `site/file-routes.d.ts`, the declaration of `virtual:file-routes`, without a
 * dev server or a build. The
 * filesystem-routing plugin writes it at `buildStart`; this loads the surface's
 * own `vite.config.ts`, so the plugin's options are the app's, and runs only
 * that plugin's `configResolved` and `buildStart`: no other plugin's hook runs
 * (the Cloudflare plugin's would load `cloudflare.config.ts`). Without it a
 * fresh checkout's first typecheck fails on a route added since the file was
 * last written.
 */
import { resolve } from 'node:path'
import { loadConfigFromFile, type Plugin, type PluginOption } from 'vite'

const root = resolve(process.argv[2] ?? 'site')
const loaded = await loadConfigFromFile(
	{ command: 'serve', mode: 'development' },
	resolve(root, 'vite.config.ts'),
	root,
	'warn',
)
const flatten = async (option: PluginOption): Promise<Plugin[]> => {
	const value = await option
	if (Array.isArray(value))
		return (await Promise.all(value.map(flatten))).flat()
	return value ? [value as Plugin] : []
}
const plugin = (await flatten(loaded?.config.plugins ?? [])).find(
	(entry) => entry.name === 'filesystem-routing',
)
const handler = <T>(hook: T | { handler: T } | undefined) =>
	hook && typeof hook === 'object' && 'handler' in hook ? hook.handler : hook
const configResolved = handler(plugin?.configResolved)
const buildStart = handler(plugin?.buildStart)
if (typeof configResolved !== 'function' || typeof buildStart !== 'function') {
	console.error(`${root}: no filesystem-routing plugin in vite.config.ts`)
	process.exit(1)
}
// Both hooks read only the plugin's options and the root, never the plugin
// context or the rest of the config.
// oxlint-disable-next-line typescript/no-explicit-any -- the hooks' contexts and arguments are Vite's and Rollup's; these two read only `root`
const call = (hook: (...args: any[]) => unknown, ...args: unknown[]) =>
	hook.call({}, ...args)
await call(configResolved, { root })
await call(buildStart, {})
