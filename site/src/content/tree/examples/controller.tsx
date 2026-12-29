import { button } from '@celados/glaze/stylex/button'
import { createTreeController, Tree } from '@celados/glaze/tree'
import * as stylex from '@stylexjs/stylex'

const s = stylex.create({
	column: { display: 'flex', flexDirection: 'column', gap: 12, width: 288 },
	row: { display: 'flex', gap: 8 },
})

export default function TreeController() {
	const tree = createTreeController()
	return (
		<div {...stylex.props(s.column)}>
			<div {...stylex.props(s.row)}>
				<button
					type="button"
					{...button({ variant: 'secondary' })}
					onClick={() => tree.expandAll()}
				>
					Expand all
				</button>
				<button
					type="button"
					{...button({ variant: 'secondary' })}
					onClick={() => tree.collapseAll()}
				>
					Collapse all
				</button>
			</div>
			<Tree
				aria-label="Paths"
				controller={tree}
				paths={['src/index.ts', 'src/lib/util.ts', 'docs/', 'README.md']}
			/>
		</div>
	)
}
