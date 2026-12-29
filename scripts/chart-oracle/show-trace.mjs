// Prints one traced part frame by frame on both sides of an oracle run, for reading a failure.
//   bun scripts/chart-oracle/show-trace.mjs <case> <theme> <trace> <part> [index]
//   e.g. bun scripts/chart-oracle/show-trace.mjs line-default light keys tooltip
import { readFileSync } from 'node:fs'
import path from 'node:path'

import { worktreeRoot } from '../worktree.mjs'

const [id, theme, trace, part, index = '0'] = process.argv.slice(2)
const data = JSON.parse(
	readFileSync(
		path.join(worktreeRoot, '.scratch/chart-oracle', id, theme, 'traces.json'),
		'utf8',
	),
)
const ref = data.ref[trace]?.rows ?? []
const gl = data.glaze[trace]?.rows ?? []
const fmt = (v) =>
	v
		? `x ${v[0].toFixed(1)} y ${v[1].toFixed(1)} w ${v[2].toFixed(1)} h ${v[3].toFixed(1)} o ${v[4].toFixed(2)}`
		: '-'
for (let i = 0; i < Math.max(ref.length, gl.length); i++) {
	console.log(
		`${String(i).padStart(3)}  ref ${fmt(ref[i]?.[part]?.[Number(index)]).padEnd(48)} glaze ${fmt(gl[i]?.[part]?.[Number(index)])}`,
	)
}
