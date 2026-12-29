import type { DocPageData, PageMeta } from './types'

import groups from '../../../scripts/discovery-groups.json'

/**
 * Every doc page, from the folders under content/: `<slug>/meta.ts` places it
 * (eager, small), `<slug>/page.ts` is its body (loaded on demand). The rail,
 * llms.txt and each page's Markdown twin come from this list; a page also
 * needs its route (routes/docs/<slug>.tsx). `introduction` is /docs; a
 * pattern's slug is `patterns/<name>`, under the `patterns` index page.
 */
export type PageEntry = {
	slug: string
	href: string
	title: string
	description: string
	group: string
	/** The public module the page documents (`switch`), when it documents one. */
	module?: string
	order: number
	ff?: string
	sdk?: string
	upstream?: { name: string; href: string }
	load: () => Promise<{ default: DocPageData }>
}

const metas = import.meta.glob<PageMeta>(
	['./*/meta.ts', './patterns/*/meta.ts'],
	{ eager: true, import: 'default' },
)
const bodies = import.meta.glob<{ default: DocPageData }>([
	'./*/page.ts',
	'./patterns/*/page.ts',
])

const purposes = new Map<string, { purpose: string; group: string }>(
	groups.flatMap((group) =>
		Object.entries(group.modules).map(([module, purpose]) => [
			module,
			{ purpose, group: group.id },
		]),
	),
)

/**
 * The rail's groups, in order: getting started, foundations, the discovery
 * groups, then the patterns index and the patterns by kind.
 */
const GROUPS = [
	{ id: 'start', title: 'Get started' },
	{ id: 'foundations', title: 'Foundations' },
	...groups
		.filter((group) => group.id !== 'support')
		.map(({ id, title }) => ({ id, title })),
	{ id: 'patterns', title: 'Patterns' },
	{ id: 'pattern-agents', title: 'Agent kit' },
	{ id: 'pattern-blocks', title: 'Blocks' },
	{ id: 'pattern-effects', title: 'Effects' },
	{ id: 'pattern-screens', title: 'Screens' },
	{ id: 'about', title: 'About' },
]

function entry(path: string, meta: PageMeta): PageEntry {
	const slug = path.slice('./'.length, -'/meta.ts'.length)
	const known = meta.module ? purposes.get(meta.module) : undefined
	if (meta.module && !known)
		throw new Error(
			`${slug}: discovery-groups.json has no module ${meta.module}`,
		)
	const description = meta.description ?? known?.purpose
	const group = meta.group ?? known?.group
	if (!description || !group)
		throw new Error(`${slug}: meta needs a description and group, or a module`)
	if (!GROUPS.some((g) => g.id === group))
		throw new Error(`${slug}: unknown group ${group}`)
	const load = bodies[`./${slug}/page.ts`]
	if (!load) throw new Error(`${slug}: no page.ts`)
	return {
		slug,
		href: slug === 'introduction' ? '/docs' : `/docs/${slug}`,
		title: meta.title,
		// The catalog line is written for agents: drop its Markdown links.
		description: description.replace(/\s*\[([^\]]+)\]\([^)]*\)\.?/g, ''),
		group,
		module: meta.module,
		order: meta.order ?? 100,
		ff: meta.ff,
		sdk: meta.sdk,
		upstream: meta.upstream,
		load,
	}
}

const byGroup = (page: PageEntry) =>
	GROUPS.findIndex((g) => g.id === page.group)

export const pages: PageEntry[] = Object.entries(metas)
	.map(([path, meta]) => entry(path, meta))
	.sort(
		(a, b) =>
			byGroup(a) - byGroup(b) ||
			a.order - b.order ||
			a.title.localeCompare(b.title),
	)

export const pageBySlug = new Map(pages.map((page) => [page.slug, page]))

/** The page a route renders; throws when the route has no registered page. */
export function pageEntry(slug: string): PageEntry {
	const page = pageBySlug.get(slug)
	if (!page) throw new Error(`no content/${slug}/meta.ts`)
	return page
}

/**
 * The Sink (routes/sink.tsx): UI SDK's sink of working tiles, not a doc page.
 * It heads the rail's top group, in the slot of FF's Showcase row.
 */
export const sink = { href: '/sink', title: 'Sink' }

/**
 * The patterns index: a top row of the rail beside the Sink, so patterns are
 * found from the first screen rather than under a heading below every library
 * group. It keeps its place in `pages` (previous and next page).
 */
export const patternsIndex = pageEntry('patterns')

/**
 * The rail: non-empty groups in order. The `patterns` group held only the
 * index, which is a top row now; the kinds of pattern follow as their groups.
 */
export const sections = GROUPS.filter((group) => group.id !== 'patterns')
	.map((group) => ({
		...group,
		pages: pages.filter((page) => page.group === group.id),
	}))
	.filter((group) => group.pages.length > 0)
