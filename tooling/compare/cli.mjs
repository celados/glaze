#!/usr/bin/env bun
// bun run compare -- --before <url|dir> --after <url|dir> [options]
// See tooling/compare/README.md.

import { chromium } from '@playwright/test'
import { existsSync, statSync } from 'node:fs'
import path from 'node:path'
import { pathToFileURL } from 'node:url'
import { parseArgs } from 'node:util'

import { compare, defaultViewports } from './compare.mjs'
import { serveStatic } from './serve.mjs'
import { isStorybook, storybookPages, storybookReady } from './storybook.mjs'

const { values } = parseArgs({
	options: {
		before: { type: 'string' },
		after: { type: 'string' },
		config: { type: 'string' },
		pages: { type: 'string' },
		filter: { type: 'string' },
		limit: { type: 'string' },
		viewports: { type: 'string' },
		concurrency: { type: 'string' },
		locale: { type: 'string' },
		nested: { type: 'string' },
		run: { type: 'string' },
		out: { type: 'string' },
		help: { type: 'boolean', short: 'h' },
	},
})

if (values.help) {
	console.log(`compare --before <url|dir> --after <url|dir> [--config file.mjs] [--pages a,b] [--filter re] [--limit n]
        [--viewports desktop,phone] [--locale en-US] [--nested 3] [--concurrency 4] [--run name] [--out dir]`)
	process.exit(0)
}

const config = values.config
	? (await import(pathToFileURL(path.resolve(values.config)).href)).default
	: {}
const opt = (key) => values[key] ?? config[key]

const servers = []
/** A directory is served statically; anything else is a base URL. */
async function resolveBase(value, side) {
	if (!value)
		throw new Error(`--${side} is required (a URL or a built directory)`)
	if (existsSync(value) && statSync(value).isDirectory()) {
		const server = await serveStatic(value)
		servers.push(server)
		console.log(`${side}: serving ${value} at ${server.url}`)
		return server.url
	}
	return value.replace(/\/$/, '')
}

const before = await resolveBase(opt('before'), 'before')
const after = await resolveBase(opt('after'), 'after')
const browser = await chromium.launch({ channel: 'chromium' })

let pages
let unmatched = { before: [], after: [] }
let pageReady = config.pageReady
const listed = values.pages?.split(',') ?? config.pages
if (listed) {
	const paths =
		typeof listed === 'function' ? await listed({ before, after }) : listed
	// `before|after` pairs two different paths (a page renamed between builds).
	pages = paths.map((p) => {
		const [b, a = b] = p.split('|')
		return {
			key: p,
			label: a === b ? p : `${b} ⇄ ${a}`,
			before: `${before}${b}`,
			after: `${after}${a}`,
		}
	})
} else if (await isStorybook(before)) {
	;({ pages, unmatched } = await storybookPages(browser, before, after))
	pageReady ??= storybookReady
	console.log(
		`storybook: ${pages.length} paired, ${unmatched.before.length} only before, ${unmatched.after.length} only after`,
	)
} else {
	pages = [{ key: '/', label: '/', before: `${before}/`, after: `${after}/` }]
}
if (values.filter) {
	const re = new RegExp(values.filter)
	pages = pages.filter((p) => re.test(p.key))
}
if (values.limit) pages = pages.slice(0, Number(values.limit))

const viewportNames = values.viewports?.split(',')
const viewports = viewportNames
	? viewportNames.map((n) => {
			const custom = /^(\d+)x(\d+)$/.exec(n)
			if (custom)
				return { name: n, width: Number(custom[1]), height: Number(custom[2]) }
			if (!defaultViewports[n]) throw new Error(`unknown viewport ${n}`)
			return defaultViewports[n]
		})
	: (config.viewports ?? [defaultViewports.desktop])

const runName =
	values.run ?? new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19)
const outDir = path.resolve(
	values.out ?? path.join('.scratch/compare', runName),
)
console.log(
	`${pages.length} page(s) × ${viewports.map((v) => v.name).join(',')} → ${outDir}`,
)

try {
	const {
		counts,
		path: reportPath,
		report,
	} = await compare({
		...config,
		before,
		after,
		pages,
		unmatched,
		viewports,
		outDir,
		pageReady,
		locale: values.locale ?? config.locale,
		nested: Number(values.nested ?? config.nested ?? 3),
		browser,
		concurrency: Number(values.concurrency ?? config.concurrency ?? 4),
		onProgress: (done, total, label) => {
			if (done % 10 === 0 || done === total)
				console.log(`${done}/${total} ${label}`)
		},
	})
	console.log(
		`\n${counts.major} major, ${counts.minor} minor in ${(report.durationMs / 60000).toFixed(1)} min`,
	)
	console.log(`report: ${reportPath}`)
} finally {
	await browser.close()
	await Promise.all(servers.map((s) => s.close()))
}
