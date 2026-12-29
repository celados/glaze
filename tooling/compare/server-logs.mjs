// Optional server-side warnings: the engine notes where each side's server log
// ends when a run starts, reads what was appended when it ends, and reports
// the warning lines the after side printed that the before side did not.
// Per run, not per page: pages run in parallel, so a line cannot be pinned on
// one of them.
import { closeSync, openSync, readSync, statSync } from 'node:fs'

const DEFAULT_PATTERN = /\b(warn(ing)?|error|exception|fatal)\b/i

/** Strip what changes between runs and sides: times, numbers, ids, ports. */
const normalize = (line) =>
	line
		.replace(/^\S*\d{2}:\d{2}:\d{2}\S*\s*/, '')
		.replace(/https?:\/\/[^\s)]+/g, '<url>')
		.replace(/\b[0-9a-f]{8,}\b/gi, '<id>')
		.replace(/\d+/g, '#')
		.trim()
		.slice(0, 240)

const size = (file) => {
	try {
		return statSync(file).size
	} catch {
		return 0
	}
}

/**
 * @param {{ before?: string; after?: string; pattern?: RegExp }} config
 */
export function startServerLogs(config) {
	return {
		pattern: config.pattern ?? DEFAULT_PATTERN,
		sides: Object.fromEntries(
			['before', 'after']
				.filter((side) => config[side])
				.map((side) => [
					side,
					{ file: config[side], from: size(config[side]) },
				]),
		),
	}
}

function appended({ file, from }) {
	const to = size(file)
	if (to <= from) return ''
	const buffer = Buffer.alloc(to - from)
	const fd = openSync(file, 'r')
	try {
		readSync(fd, buffer, 0, buffer.length, from)
	} finally {
		closeSync(fd)
	}
	return buffer.toString('utf8')
}

/** The warning lines each side's server printed during the run. */
export function readServerLogs(state) {
	const lines = {}
	for (const [side, entry] of Object.entries(state.sides))
		lines[side] = [
			...new Set(
				appended(entry)
					.split('\n')
					.filter((line) => state.pattern.test(line))
					.map(normalize),
			),
		]
	const old = new Set(lines.before ?? [])
	return {
		before: lines.before ?? [],
		after: lines.after ?? [],
		fresh: (lines.after ?? []).filter((line) => !old.has(line)),
	}
}

/** One finding per new server line: an error is major, a warning minor. */
export function serverFindings(server) {
	return server.fresh.slice(0, 20).map((line) => ({
		severity: /\b(error|exception|fatal)\b/i.test(line) ? 'major' : 'minor',
		kind: 'server',
		symptom: `new server ${/\b(error|exception|fatal)\b/i.test(line) ? 'error' : 'warning'}: ${line}`,
		size: 0.5,
		page: '(server log)',
		pageKey: '(server log)',
		viewport: '-',
		metrics: { line },
	}))
}
