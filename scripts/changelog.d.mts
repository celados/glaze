export interface ReleaseGroup {
	title: string
	entries: string[]
}
export interface Release {
	version: string
	/** YYYY-MM-DD, the release commit's date. */
	date: string
	sha: string
	url: string
	headline?: string
	groups: ReleaseGroup[]
	/** Public modules this release ships that the release before it did not. */
	added: string[]
}
export function changelog(cwd?: string): Release[]
export function publicModules(
	exports: Record<string, unknown> | undefined,
	files: string[],
): Set<string>
export function releaseMarkdown(release: Release): string
