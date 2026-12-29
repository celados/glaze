import { Button } from '@celados/glaze/button'
import * as stylex from '@stylexjs/stylex'

const s = stylex.create({
	row: { display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 8 },
})

export default function ButtonShortcut() {
	return (
		<div {...stylex.attrs(s.row)}>
			<Button label="Add" shortcut="mod+enter" />
			<Button variant="secondary" label="Search" shortcut="mod+k" />
			<Button variant="tertiary" label="Save" shortcut="ctrl+s" />
		</div>
	)
}
