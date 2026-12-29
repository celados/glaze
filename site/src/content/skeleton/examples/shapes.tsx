import { skeleton } from '@celados/glaze/stylex/skeleton'
import * as stylex from '@stylexjs/stylex'

const s = stylex.create({
	block: { width: 64, height: 40 },
	line: { width: 120, height: 12 },
	circle: { width: 40 },
})

export default function SkeletonShapes() {
	return (
		<>
			<span aria-hidden="true" {...skeleton({}, s.block)} />
			<span aria-hidden="true" {...skeleton({ shape: 'line' }, s.line)} />
			<span aria-hidden="true" {...skeleton({ shape: 'circle' }, s.circle)} />
		</>
	)
}
