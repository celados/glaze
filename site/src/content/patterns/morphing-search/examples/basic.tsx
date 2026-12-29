import {
	IconBlocks,
	IconBookOpen,
	IconBot,
	IconFolderOpen,
	IconPalette,
} from '@celados/glaze/icons'
import * as stylex from '@stylexjs/stylex'
import { createSignal } from 'solid-js'

import {
	MorphingSearch,
	type MorphingSearchItem,
} from '~/patterns/blocks/morphing-search'

const c = stylex.create({
	preview: {
		display: 'flex',
		flexDirection: 'column',
		alignItems: 'center',
		gap: 12,
		minHeight: 420,
		paddingTop: 48,
		width: '100%',
	},
	row: {
		display: 'flex',
		alignItems: 'center',
		gap: 12,
		width: 352,
		maxWidth: '100%',
	},
	field: { width: 288, maxWidth: '100%' },
	picked: { margin: 0, fontSize: 13, opacity: 0.7 },
})

const items: MorphingSearchItem[] = [
	{
		id: 'project-folder',
		title: 'Project Folder',
		description: 'Block · Files and previews',
		keywords: ['files', 'overlay'],
		icon: IconFolderOpen,
	},
	{
		id: 'motion-components',
		title: 'Motion components',
		description: 'Collection · Interaction primitives',
		keywords: ['animation', 'components'],
		icon: IconBlocks,
	},
	{
		id: 'agent-interfaces',
		title: 'Agent interfaces',
		description: 'Collection · AI building blocks',
		keywords: ['ai', 'chat'],
		icon: IconBot,
	},
	{
		id: 'installation',
		title: 'Installation guide',
		description: 'Documentation · Add your first component',
		keywords: ['setup'],
		icon: IconBookOpen,
	},
	{
		id: 'design-tokens',
		title: 'Design tokens',
		description: 'Documentation · Color, type, and motion',
		keywords: ['theme', 'styles'],
		icon: IconPalette,
	},
]

export default function MorphingSearchBasic() {
	const [picked, setPicked] = createSignal('nothing yet')
	return (
		<div {...stylex.attrs(c.preview)}>
			<div {...stylex.attrs(c.row)}>
				<div {...stylex.attrs(c.field)}>
					<MorphingSearch
						items={items}
						placeholder="Find components"
						onSelect={(item) => setPicked(item.title)}
					/>
				</div>
				<MorphingSearch
					items={items}
					placeholder="Find components"
					shortcut=""
					iconOnly
					onSelect={(item) => setPicked(item.title)}
				/>
			</div>
			<p {...stylex.attrs(c.picked)}>Opened: {picked()}</p>
		</div>
	)
}
