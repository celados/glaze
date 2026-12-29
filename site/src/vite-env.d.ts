/// <reference types="vite/client" />
/// <reference types="@solidjs/vite-plugin/boundary-modules" />
/// <reference types="@solidjs/vite-plugin/virtual-modules" />
/// <reference types="../file-routes.d.ts" />

declare module '*?code' {
	const code: import('./content/types').Code
	export default code
}

declare module 'virtual:glaze-changelog' {
	/** Every release, newest first (site/vite/changelog.ts). */
	const releases: {
		version: string
		/** The release commit's date, YYYY-MM-DD. */
		date: string
		sha: string
		url: string
		/** What the release commit's subject says beyond the version. */
		headline?: string
		/** Features, Fixes, Changes: each entry one Markdown line. */
		groups: { title: string; entries: string[] }[]
		/** Public modules this release ships for the first time (or again). */
		added: string[]
		/** The release as Markdown, without its heading (the `.md` twin). */
		markdown: string
	}[]
	export default releases
}

declare module '*?pattern' {
	const source: import('./content/types').PatternSource
	export default source
}
