/**
 * A doc page section's anchor, from its title: `Context menu` → `context-menu`.
 * DocPage puts it on the `<section>`; FF links that land on a section
 * (content/coverage.ts) point at it.
 */
export function sectionId(title: string): string {
	return title
		.toLowerCase()
		.replace(/[^a-z0-9]+/g, '-')
		.replace(/^-|-$/g, '')
}
