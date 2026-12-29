import { colors, size } from '@celados/glaze/tokens.stylex'
import { Tree, type TreeItemData } from '@celados/glaze/tree'
import * as stylex from '@stylexjs/stylex'
import { createSignal } from 'solid-js'

const s = stylex.create({
	column: { display: 'flex', flexDirection: 'column', gap: 12, width: 288 },
	readout: { margin: 0, fontSize: size.text, color: colors.mutedForeground },
})

const files: TreeItemData[] = [
	{
		value: 'app',
		label: 'app',
		children: [
			{ value: 'app/layout.tsx', label: 'layout.tsx' },
			{ value: 'app/page.tsx', label: 'page.tsx' },
			{
				value: 'app/settings',
				label: 'settings',
				children: [{ value: 'app/settings/page.tsx', label: 'page.tsx' }],
			},
		],
	},
	{
		value: 'components',
		label: 'components',
		children: [
			{ value: 'components/button.tsx', label: 'button.tsx' },
			{ value: 'components/card.tsx', label: 'card.tsx', disabled: true },
		],
	},
	{ value: 'package.json', label: 'package.json' },
	{ value: 'README.md', label: 'README.md' },
]

export default function TreeMultiple() {
	const [value, setValue] = createSignal<string[]>(['package.json'])
	return (
		<div {...stylex.attrs(s.column)}>
			<Tree
				aria-label="Files"
				mode="multiple"
				items={files}
				defaultExpanded={['app']}
				value={value()}
				onValueChange={setValue}
			/>
			<p {...stylex.attrs(s.readout)}>
				Selected: {value().join(', ') || 'nothing'}
			</p>
		</div>
	)
}
