import releases from 'virtual:glaze-changelog'

import type { PageEntry } from '../content/pages'

/** How many days the rail dots a page after it went out (FF's NEW_FOR_DAYS). */
const NEW_FOR_DAYS = 30

const DAY = 24 * 60 * 60 * 1000

/**
 * The day each public module went out: the date of the latest release that
 * shipped it when the release before did not (`added` in
 * scripts/changelog.mjs, derived from git at build time). The one source for
 * the rail's dots; nothing is kept by hand.
 */
const OUT = new Map<string, string>()
// Newest first: the first release listing a module is its latest arrival.
for (const release of releases)
	for (const module of release.added)
		if (!OUT.has(module)) OUT.set(module, release.date)

/** The day a page went out: the day its module did. */
const pageOut = (page: Pick<PageEntry, 'module'>) =>
	page.module ? OUT.get(page.module) : undefined

/**
 * Whether a page went out in the last NEW_FOR_DAYS days, `now` included. Read
 * with the visitor's clock after mount, never while rendering: the page is
 * cached at the edge (docs/site.md, Never cached), so a dot comes and goes on
 * its day without a deploy.
 */
export function isRecent(page: Pick<PageEntry, 'module'>, now: number) {
	const out = pageOut(page)
	if (!out) return false
	const at = Date.parse(out)
	return at > now - NEW_FOR_DAYS * DAY && at <= now
}
