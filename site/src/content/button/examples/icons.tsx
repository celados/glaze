import { Button } from '@celados/glaze/button'
import { IconArrowRight, IconPlus, IconSearch } from '@celados/glaze/icons'
import * as stylex from '@stylexjs/stylex'

const s = stylex.create({
	row: { display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 8 },
})

export default function ButtonIcons() {
	return (
		<div {...stylex.props(s.row)}>
			<Button leadingIcon={IconPlus} label="Create" />
			<Button variant="secondary" trailingIcon={IconArrowRight} label="Next" />
			<Button
				variant="tertiary"
				leadingIcon={IconSearch}
				trailingIcon={IconArrowRight}
				label="Search"
			/>
		</div>
	)
}
