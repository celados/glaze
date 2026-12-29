import type { Plugin } from 'vite-plus'

import { changelog, releaseMarkdown } from '../../scripts/changelog.mjs'

const ID = 'virtual:glaze-changelog'

/**
 * `import releases from 'virtual:glaze-changelog'`: every release, newest
 * first, as scripts/changelog.mjs gives it plus its `markdown` (the agent
 * twin's text), derived from git at build time by
 * scripts/changelog.mjs (docs/site.md, Changelog). The build fails on a
 * shallow clone rather than ship a truncated changelog.
 */
export function changelogModule(repo: string): Plugin {
	return {
		name: 'glaze-site:changelog',
		resolveId: (id) => (id === ID ? `\0${ID}` : null),
		load(id) {
			if (id !== `\0${ID}`) return null
			const releases = changelog(repo).map((release) => ({
				...release,
				markdown: releaseMarkdown(release),
			}))
			return `export default ${JSON.stringify(releases)}`
		},
	}
}
