// The gateway Worker in front of the site's pages (site/gateway/,
// docs/site.md#edge-cache): builds it, holds it to its limits, deploys it
// when its inputs or the live site Worker version changed.
//
//   bun scripts/site-gateway.ts check                       build; fail over 20 KB or on a module outside site/gateway/
//   bun scripts/site-gateway.ts deploy [--site-version ID]  check, then deploy with SITE_VERSION unless the live tag matches
//
// The tag is a hash of the bundle's modules, wrangler.jsonc, and the target
// `SITE_VERSION`, so a rerun with no changes (including the site version)
// skips the deploy while every new site upload updates `SITE_VERSION` on the
// gateway before promotion (scripts/site-deploy.ts).
// Standalone `deploy` without `--site-version` reads the live 100%
// `glaze-explorer` version (for rollback recovery) and needs CLOUDFLARE_API_TOKEN.
import { spawnSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, relative, resolve } from 'node:path'

const GATEWAY = resolve(import.meta.dirname, '../site/gateway')
const CONFIG = join(GATEWAY, 'wrangler.jsonc')
const SITE_CONFIG = resolve(import.meta.dirname, '../site/wrangler.jsonc')
const LIMIT = 20 * 1024

function wrangler(args: string[], config = CONFIG): string {
	const run = spawnSync('bunx', ['wrangler', ...args, '--config', config], {
		encoding: 'utf8',
		env: {
			...process.env,
			WRANGLER_SEND_METRICS: 'false',
			WRANGLER_HIDE_BANNER: 'true',
		},
	})
	if (run.status !== 0)
		throw new Error(`wrangler ${args[0]} failed:\n${run.stdout}${run.stderr}`)
	return run.stdout
}

type Meta = {
	inputs: Record<string, unknown>
	outputs: Record<string, { bytes: number }>
}

/**
 * Deterministic version tag over the gateway's bundle inputs, config, and
 * target `SITE_VERSION` (when deploying). Changing any file or `siteVersion`
 * changes the tag; identical inputs + version keep the same tag so deploy skips.
 */
export function gatewayTag(
	entries: ReadonlyArray<readonly [string, string | Buffer]>,
	siteVersion?: string,
): string {
	const hash = createHash('sha256')
	for (const [name, content] of [...entries].sort(([a], [b]) =>
		a < b ? -1 : a > b ? 1 : 0,
	)) {
		hash.update(`${name}\0`)
		hash.update(content)
		hash.update('\0')
	}
	const version = siteVersion?.trim()
	if (version) hash.update(`SITE_VERSION\0${version}\0`)
	return hash.digest('hex').slice(0, 16)
}

/** Builds the bundle as a deploy would; returns its size and tag. */
function build(siteVersion?: string): { bytes: number; tag: string } {
	const out = mkdtempSync(join(tmpdir(), 'glaze-gateway-'))
	try {
		wrangler([
			'deploy',
			'--dry-run',
			'--outdir',
			out,
			'--metafile',
			join(out, 'meta.json'),
		])
		const meta: Meta = JSON.parse(readFileSync(join(out, 'meta.json'), 'utf8'))
		// esbuild names inputs relative to the config's directory.
		const inputs = Object.keys(meta.inputs).map((input) =>
			resolve(GATEWAY, input),
		)
		const outside = inputs.filter((file) => !file.startsWith(`${GATEWAY}/`))
		if (outside.length)
			throw new Error(
				`The gateway imports outside site/gateway/ (docs/site.md#edge-cache):\n  ${outside.map((file) => relative(process.cwd(), file)).join('\n  ')}`,
			)
		const bytes = Object.entries(meta.outputs)
			.filter(([file]) => file.endsWith('.js'))
			.reduce((sum, [, output]) => sum + output.bytes, 0)
		if (bytes > LIMIT)
			throw new Error(
				`The gateway bundle is ${bytes} bytes, over ${LIMIT} (docs/site.md#edge-cache).`,
			)
		const entries = [...inputs, CONFIG].map(
			(file) => [relative(GATEWAY, file), readFileSync(file)] as const,
		)
		return { bytes, tag: gatewayTag(entries, siteVersion) }
	} finally {
		rmSync(out, { recursive: true, force: true })
	}
}

/**
 * The version ID taking 100% of `glaze-explorer`'s traffic. Required when
 * deploying the gateway so `SITE_VERSION` matches the just-deployed site.
 */
function liveSiteVersion(): string {
	const status = JSON.parse(
		wrangler(['deployments', 'status', '--json'], SITE_CONFIG),
	) as { versions?: { version_id: string; percentage: number }[] }
	const live = status.versions?.find((version) => version.percentage === 100)
	if (!live?.version_id)
		throw new Error(
			'gateway: could not read live glaze-explorer version (no 100% deployment)',
		)
	return live.version_id
}

/**
 * The tag of the version taking all of the gateway's traffic. Undefined when
 * there is none (no deployment yet, a gradual rollout) or it cannot be read:
 * deploying again is harmless, skipping a changed gateway is not.
 */
function liveTag(): string | undefined {
	try {
		const status = JSON.parse(
			wrangler(['deployments', 'status', '--json']),
		) as { versions?: { version_id: string; percentage: number }[] }
		const live = status.versions?.find((version) => version.percentage === 100)
		if (!live) return undefined
		const version = JSON.parse(
			wrangler(['versions', 'view', live.version_id, '--json']),
		) as { annotations?: Record<string, string> }
		return version.annotations?.['workers/tag']
	} catch (error) {
		console.warn(
			`gateway: live version unread, deploying (${(error as Error).message.trim()})`,
		)
		return undefined
	}
}

function siteVersionFlag(argv: string[]): string | undefined {
	const index = argv.indexOf('--site-version')
	if (index === -1) return undefined
	const value = argv[index + 1]?.trim()
	if (!value) throw new Error('--site-version requires a version ID')
	return value
}

if (
	process.argv[1] &&
	resolve(process.argv[1]) === resolve(import.meta.filename)
) {
	const command = process.argv[2]
	if (command !== 'check' && command !== 'deploy') {
		console.error(
			'usage: bun scripts/site-gateway.ts check|deploy [--site-version <id>]',
		)
		process.exit(2)
	}
	try {
		const siteVersion =
			command === 'deploy'
				? (siteVersionFlag(process.argv.slice(3)) ?? liveSiteVersion())
				: undefined
		const { bytes, tag } = build(siteVersion)
		console.log(
			`gateway: ${bytes} bytes, tag ${tag}${siteVersion ? `, site ${siteVersion}` : ''}`,
		)
		if (command === 'deploy') {
			if (liveTag() === tag) console.log('gateway: unchanged, not deployed')
			else {
				wrangler([
					'deploy',
					'--tag',
					tag,
					'--var',
					`SITE_VERSION:${siteVersion}`,
				])
				console.log(`gateway: deployed ${tag} (site ${siteVersion})`)
			}
		}
	} catch (error) {
		console.error((error as Error).message)
		process.exit(1)
	}
}
