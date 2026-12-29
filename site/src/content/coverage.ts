import { sectionId } from '../lib/section-id'

/**
 * What the site covers, held against two inventories by `scripts/site-check.ts`
 * (docs/site.md#checks):
 *
 * - **Fluid Functionalism's pages.** Every docs page FF's llms.txt lists lands
 *   on exactly one counterpart here: a page of the same slug, a page whose
 *   `meta.ff` names it (paired), a section of a page (`ffMapped`), or nothing,
 *   with the reason (`ffAbsent`). A paired or mapped slug that is not a page of
 *   ours answers `/docs/<ff>` with a 301 to it (`ffRedirects`, served by
 *   middleware.ts), so FF's URLs work on this site.
 * - **Glaze's public components.** Every `src/components/<name>.tsx` module
 *   has a page whose `meta.module` names it, or is declared in `helpers`.
 *
 * Kept free of `pages.ts` (Vite's glob) so the check imports it under Bun.
 */

/** A page as this module reads it: its slug and its meta's `ff` / `module`. */
export type PageRef = { slug: string; ff?: string; module?: string }

/**
 * FF pages a section of one of ours covers, by FF slug: `page` is our slug,
 * `section` the section's title (its anchor is `sectionId(section)`). A
 * `page` alone settles an FF slug several of our pages claim in `meta.ff`.
 */
const ffMapped: Record<string, { page: string; section?: string }> = {
	'checkbox-group': { page: 'checkbox', section: 'Group' },
	'context-menu': { page: 'menu', section: 'Context menu' },
	textarea: { page: 'input', section: 'Textarea' },
	// FF's InputGroup: labeled fields with a leading icon and an error each.
	'input-group': { page: 'field', section: 'Icons' },
}

/** FF pages with no counterpart here, by FF slug, each with the reason. */
const ffAbsent: Record<string, string> = {
	guardrails:
		"FF's lint rules for React projects built on its registry (ESLint and Oxlint, className checks). Glaze's design rules ship as its own StyleX lint preset (`@celados/glaze/lint`), documented in the README, not a page",
	skill:
		"FF's agent skill carries FF's React craft. Glaze ships its own (skills/glaze, in the package), installed from the Introduction's Installation, not a page",
}

/**
 * Public component modules with no page of their own, each with where it is
 * documented instead. A component gets a page, not a line here.
 */
const helpers: Record<string, string> = {
	'area-chart-loading':
		"AreaChart's loading placeholder: the Area chart page's Placeholder example",
	'bar-chart-loading':
		"BarChart's loading placeholder: the Bar chart page's API (BarChartLoading)",
	'line-chart-loading':
		"LineChart's loading placeholder: the Line chart page's design notes and `status`",
	'chart-legend':
		'The legend the chart pages compose: Line, Radar, Candlestick and Composed chart legend examples',
	'chart-brush-layout':
		"A chart's brush strip layout: the Line chart page's brush example",
	'projection-path':
		"A forecast path builder for a chart's `projectionLines`: the Line chart page's projection example",
	motion:
		'The `ref` adapter that mounts a `motion/*` attachment, not a component: used by the Fluid hover, Breadcrumb and Aspect ratio examples',
}

const href = (slug: string, section?: string) =>
	`/docs/${slug}${section ? `#${sectionId(section)}` : ''}`

/** Pages by the FF slug their `meta.ff` claims, leaving out a page whose own slug it is. */
function claims(pages: PageRef[]) {
	const by = new Map<string, string[]>()
	for (const page of pages)
		if (page.ff && page.ff !== page.slug)
			by.set(page.ff, [...(by.get(page.ff) ?? []), page.slug])
	return by
}

/**
 * The FF slugs this site answers with a redirect: FF slug → our URL (with
 * the section's anchor). A slug that is one of our pages never redirects.
 */
export function ffRedirects(pages: PageRef[]): Map<string, string> {
	const ours = new Set(pages.map((page) => page.slug))
	const out = new Map<string, string>()
	for (const [ff, slugs] of claims(pages))
		if (!ours.has(ff) && slugs.length === 1) out.set(ff, href(slugs[0]!))
	for (const [ff, { page, section }] of Object.entries(ffMapped))
		if (!ours.has(ff)) out.set(ff, href(page, section))
	return out
}

type FfRow = {
	ff: string
	resolution: 'paired' | 'redirect' | 'mapped' | 'absent'
	/** Our URL, or the reason it is absent. */
	to: string
}

/**
 * Each of FF's slugs and how it lands here, and every way the declarations
 * disagree with FF's list or with the pages: an FF slug with no counterpart,
 * one several pages claim with no `ffMapped` entry, a declaration that is
 * stale (FF dropped the slug, or a page now covers it), a `meta.ff` naming no
 * FF page, a mapping to no page.
 */
export function resolveFf(
	ffSlugs: readonly string[],
	pages: PageRef[],
): { rows: FfRow[]; errors: string[] } {
	const ours = new Set(pages.map((page) => page.slug))
	const claimed = claims(pages)
	const onFf = new Set(ffSlugs)
	const rows: FfRow[] = []
	const errors: string[] = []
	for (const ff of ffSlugs) {
		const mapped = ffMapped[ff]
		const absent = ffAbsent[ff]
		const slugs = claimed.get(ff) ?? []
		if (ours.has(ff)) {
			rows.push({ ff, resolution: 'paired', to: href(ff) })
			if (mapped || absent)
				errors.push(`${ff}: is a page here; drop its ffMapped/ffAbsent entry`)
		} else if (mapped) {
			rows.push({
				ff,
				resolution: mapped.section ? 'mapped' : 'redirect',
				to: href(mapped.page, mapped.section),
			})
			if (slugs.length === 1)
				errors.push(
					`${ff}: ${slugs[0]}'s meta.ff pairs it; drop its ffMapped entry`,
				)
			if (absent) errors.push(`${ff}: both mapped and declared absent`)
		} else if (slugs.length === 1) {
			rows.push({ ff, resolution: 'redirect', to: href(slugs[0]!) })
			if (absent)
				errors.push(
					`${ff}: ${slugs[0]}'s meta.ff pairs it; drop its ffAbsent entry`,
				)
		} else if (slugs.length > 1) {
			errors.push(`${ff}: claimed by ${slugs.join(', ')}; pick one in ffMapped`)
		} else if (absent) {
			rows.push({ ff, resolution: 'absent', to: absent })
		} else {
			errors.push(
				`${ff}: FF's page has no counterpart; add a page, meta.ff, ffMapped or ffAbsent entry`,
			)
		}
	}
	for (const ff of [...Object.keys(ffMapped), ...Object.keys(ffAbsent)])
		if (!onFf.has(ff))
			errors.push(`${ff}: declared in coverage.ts, not on FF's llms.txt`)
	for (const page of pages)
		if (page.ff && !onFf.has(page.ff))
			errors.push(`${page.slug}: meta.ff ${page.ff} is not on FF's llms.txt`)
	for (const [ff, { page }] of Object.entries(ffMapped))
		if (!ours.has(page)) errors.push(`${ff}: ffMapped to no page ${page}`)
	return { rows, errors }
}

/**
 * Public component modules with neither a page (`meta.module`) nor a
 * `helpers` line, and stale `helpers` lines (a page now covers the module, or
 * the module is gone).
 */
export function uncoveredModules(
	modules: readonly string[],
	pages: PageRef[],
): string[] {
	const documented = new Set(pages.map((page) => page.module))
	const errors: string[] = []
	for (const module of modules)
		if (!documented.has(module) && !(module in helpers))
			errors.push(
				`${module}: src/components/${module}.tsx has no site page (meta.module) and no helpers line`,
			)
	for (const module of Object.keys(helpers)) {
		if (!modules.includes(module))
			errors.push(`${module}: helpers names no public component module`)
		else if (documented.has(module))
			errors.push(`${module}: has a page now; drop its helpers line`)
	}
	return errors
}
