// Production CPU and wall time of the site's Workers per page, from Workers
// Observability (docs/site.md#checks). Reads through the `cf` CLI, signed in
// to the account in site/wrangler.jsonc.
//
//   bun scripts/site-cpu.ts                      last 24h, per path: every site Worker run
//   bun scripts/site-cpu.ts --hours 2 --pages    only renders (the cached `Pages` entrypoint)
//   bun scripts/site-cpu.ts --gateway --total    the gateway Worker (hits are only this), one row
//   bun scripts/site-cpu.ts --since 2026-12-09T14:05Z --hits
//                                                per path: requests, renders, edge hit rate
//
// A cache hit runs the gateway Worker (about 0 ms CPU) but never the site
// Worker, so `--hits` reads the hit rate as 1 - renders / gateway requests.
import { spawnSync } from 'node:child_process'
import { readFileSync } from 'node:fs'

const args = process.argv.slice(2)
const flag = (name: string) => {
	const i = args.indexOf(`--${name}`)
	return i < 0 ? undefined : args[i + 1]
}
const account = /"account_id":\s*"([0-9a-f]+)"/.exec(
	readFileSync(new URL('../site/wrangler.jsonc', import.meta.url), 'utf8'),
)![1]!
const to = flag('until') ? Date.parse(flag('until')!) : Date.now()
const from = flag('since')
	? Date.parse(flag('since')!)
	: to - Number(flag('hours') ?? 24) * 3_600_000
const service = (value: string) => ({
	key: '$metadata.service',
	operation: 'eq',
	type: 'string',
	value,
})
const site = service('glaze-explorer')
// The gateway Worker (site/gateway/): every routed page request, hit or miss.
const gateway = service('glaze-site-gateway')
const fetches = {
	key: '$workers.eventType',
	operation: 'eq',
	type: 'string',
	value: 'fetch',
}
const pages = {
	key: '$workers.entrypoint',
	operation: 'eq',
	type: 'string',
	value: 'Pages',
}
const stat = (operator: string, key: string) => ({
	operator,
	key,
	keyType: 'number',
})

function query(filters: object[], calculations: object[]) {
	const body = {
		queryId: 'glaze-site-cpu',
		timeframe: { from, to },
		view: 'calculations',
		dry: true,
		parameters: {
			datasets: ['cloudflare-workers'],
			filters,
			calculations,
			groupBys: args.includes('--total')
				? []
				: [{ type: 'string', value: '$workers.event.path' }],
			limit: 1000,
		},
	}
	const run = spawnSync(
		'cf',
		['observability', 'telemetry', 'query', '--body', JSON.stringify(body)],
		{
			encoding: 'utf8',
			env: { ...process.env, CLOUDFLARE_ACCOUNT_ID: account },
		},
	)
	if (run.status !== 0) {
		console.error(run.stdout, run.stderr)
		process.exit(1)
	}
	// One row per path: the calculations' values in the order asked.
	const rows = new Map<string, number[]>()
	JSON.parse(run.stdout).calculations.forEach(
		(
			c: { aggregates: { groups?: { value: string }[]; value: number }[] },
			i: number,
		) => {
			for (const a of c.aggregates) {
				const path = a.groups?.map((g) => g.value).join(' ') ?? ''
				const row = rows.get(path) ?? []
				row[i] = a.value
				rows.set(path, row)
			}
		},
	)
	return rows
}

const n = (value: number | undefined) =>
	String(Math.round(value ?? 0)).padStart(6)

if (args.includes('--hits')) {
	const all = query([gateway, fetches], [{ operator: 'count' }])
	const renders = query([site, fetches, pages], [{ operator: 'count' }])
	const total = { requests: 0, renders: 0 }
	console.log(`${'path'.padEnd(40)} requests renders hit rate`)
	for (const [path, row] of [...all].sort(
		(a, b) => (b[1][0] ?? 0) - (a[1][0] ?? 0),
	)) {
		const rendered = renders.get(path)?.[0] ?? 0
		const requests = row[0] ?? 0
		total.requests += requests
		total.renders += rendered
		const rate = requests ? 1 - rendered / requests : 0
		console.log(
			`${path.padEnd(40)} ${n(requests)}   ${n(rendered)}  ${(rate * 100).toFixed(0).padStart(5)}%`,
		)
	}
	console.log(
		`${'all'.padEnd(40)} ${n(total.requests)}   ${n(total.renders)}  ${(total.requests ? (1 - total.renders / total.requests) * 100 : 0).toFixed(0).padStart(5)}%`,
	)
} else {
	const filters = args.includes('--pages')
		? [site, fetches, pages]
		: args.includes('--gateway')
			? [gateway, fetches]
			: [site, fetches]
	// Counted apart: next to a stat over a key, the count drops the events whose
	// value is 0, and the gateway often runs in 0 ms of CPU.
	const counts = query(filters, [{ operator: 'count' }])
	const stats = query(filters, [
		stat('median', '$workers.cpuTimeMs'),
		stat('p90', '$workers.cpuTimeMs'),
		stat('p99', '$workers.cpuTimeMs'),
		stat('median', '$workers.wallTimeMs'),
		stat('p90', '$workers.wallTimeMs'),
	])
	const rows = new Map(
		[...counts].map(([path, [count]]) => [
			path,
			[count!, ...(stats.get(path) ?? [])],
		]),
	)
	console.log(
		`${'path'.padEnd(40)}  count cpu50  cpu90  cpu99 wall50 wall90 (ms)`,
	)
	for (const [path, row] of [...rows].sort(
		(a, b) => (b[1][0] ?? 0) - (a[1][0] ?? 0),
	))
		console.log(
			`${path.padEnd(40)}${Array.from({ length: 6 }, (_, i) => n(row[i])).join(' ')}`,
		)
}
