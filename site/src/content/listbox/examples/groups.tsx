import { Listbox } from '@celados/glaze/listbox'
import * as stylex from '@stylexjs/stylex'

const s = stylex.create({ column: { width: 288, maxWidth: '100%' } })

export default function ListboxGroups() {
	return (
		<div {...stylex.props(s.column)}>
			<Listbox
				aria-label="Produce"
				multiple
				defaultValue={['Banana']}
				items={[
					{
						type: 'group',
						label: 'Fruits',
						items: ['Apple', 'Banana', 'Orange'],
					},
					{ type: 'separator' },
					{ type: 'group', label: 'Vegetables', items: ['Carrot', 'Broccoli'] },
				]}
			/>
		</div>
	)
}
