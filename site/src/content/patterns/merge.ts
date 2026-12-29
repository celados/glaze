import type { PatternSource } from '../types'

/**
 * One copy-in source for a page that documents several pattern folders (a
 * family such as the action swaps): every file once, the imports merged.
 */
export function mergeSources(...sources: PatternSource[]): PatternSource {
	const files = new Map(
		sources.flatMap((source) => source.files.map((file) => [file.path, file])),
	)
	const union = (pick: (source: PatternSource) => string[]) =>
		[...new Set(sources.flatMap(pick))].sort()
	return {
		files: [...files.values()],
		modules: union((source) => source.modules),
		packages: union((source) => source.packages),
	}
}
