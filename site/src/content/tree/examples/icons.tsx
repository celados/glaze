import { IconFile, IconFolder } from '@celados/glaze/icons'
import { Tree, TreeItem } from '@celados/glaze/tree'
import * as stylex from '@stylexjs/stylex'

const s = stylex.create({
	frame: { width: 288 },
})

export default function TreeIcons() {
	return (
		<div {...stylex.props(s.frame)}>
			<Tree aria-label="Project" defaultExpanded={['src']}>
				<TreeItem value="src" label="src" icon={IconFolder}>
					<TreeItem value="src/index.ts" label="index.ts" icon={IconFile} />
					<TreeItem value="src/app.tsx" label="app.tsx" icon={IconFile} />
				</TreeItem>
				<TreeItem value="package.json" label="package.json" icon={IconFile} />
			</Tree>
		</div>
	)
}
