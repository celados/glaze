import { colors, size } from '@celados/glaze/tokens.stylex'
import { Tree, type TreeItemData } from '@celados/glaze/tree'
import * as stylex from '@stylexjs/stylex'
import { createSignal } from 'solid-js'

const s = stylex.create({
	column: { display: 'flex', flexDirection: 'column', gap: 12, width: 288 },
	readout: { margin: 0, fontSize: size.text, color: colors.mutedForeground },
})

const stack: TreeItemData[] = [
	{
		value: 'frontend',
		label: 'Frontend',
		children: [
			{ value: 'react', label: 'React' },
			{ value: 'vue', label: 'Vue' },
			{ value: 'svelte', label: 'Svelte', disabled: true },
		],
	},
	{ value: 'node', label: 'Node' },
]

export default function TreeCheckable() {
	const [checked, setChecked] = createSignal<string[]>(['react'])
	return (
		<div {...stylex.props(s.column)}>
			<Tree
				aria-label="Stack"
				items={stack}
				mode="none"
				checkable
				checked={checked()}
				onCheckedChange={setChecked}
				defaultExpanded={['frontend']}
			/>
			<p {...stylex.props(s.readout)}>
				Checked: {checked().join(', ') || 'none'}
			</p>
		</div>
	)
}
