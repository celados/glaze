import {
	SegmentedControl,
	SegmentedControlItem,
} from '@celados/glaze/segmented-control'
import { Select, SelectContent, SelectTrigger } from '@celados/glaze/select'
import { button } from '@celados/glaze/stylex/button'
import { input } from '@celados/glaze/stylex/input'
import { size } from '@celados/glaze/tokens.stylex'
import * as stylex from '@stylexjs/stylex'

const s = stylex.create({
	// `size.gap` steps with the ladder too: 8px, 4px compact.
	toolbar: {
		display: 'flex',
		flexWrap: 'wrap',
		alignItems: 'center',
		justifyContent: 'center',
		gap: size.gap,
	},
	search: { width: 160 },
})

export default function SizesToolbar() {
	return (
		<div {...stylex.attrs(s.toolbar)}>
			<input
				aria-label="Search"
				placeholder="Search issues"
				{...input({}, s.search)}
			/>
			<Select
				items={['All issues', 'Assigned to me', 'Created by me']}
				defaultValue="All issues"
			>
				<SelectTrigger aria-label="View" />
				<SelectContent />
			</Select>
			<SegmentedControl aria-label="Layout" defaultValue="list">
				<SegmentedControlItem value="list" label="List" />
				<SegmentedControlItem value="board" label="Board" />
			</SegmentedControl>
			<button type="button" {...button()}>
				New issue
			</button>
		</div>
	)
}
