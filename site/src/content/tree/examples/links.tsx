import { Tree, type TreeItemData } from '@celados/glaze/tree'
import * as stylex from '@stylexjs/stylex'
import { createSignal } from 'solid-js'

const s = stylex.create({
	frame: { width: 288 },
})

const pages: TreeItemData[] = [
	{
		value: 'guides',
		label: 'Guides',
		children: [
			{ value: 'introduction', label: 'Introduction', href: '/docs' },
			{ value: 'switch', label: 'Switch', href: '/docs/switch' },
		],
	},
	{ value: 'credits', label: 'Credits', href: '/docs/credits' },
]

export default function TreeLinks() {
	// The app's router owns the current page; this demo keeps it in a signal.
	const [current, setCurrent] = createSignal('introduction')
	return (
		<div {...stylex.attrs(s.frame)}>
			<Tree
				aria-label="Docs"
				items={pages}
				mode="none"
				defaultExpanded={['guides']}
				current={current()}
				onAction={(value) => {
					if (value !== 'guides') setCurrent(value)
				}}
			/>
		</div>
	)
}
