import { FileInput } from '@celados/glaze/file-input'
import * as stylex from '@stylexjs/stylex'

const s = stylex.create({ column: { width: 400, maxWidth: '100%' } })

export default function FileInputDisabled() {
	return (
		<div {...stylex.attrs(s.column)}>
			<FileInput multiple disabled />
		</div>
	)
}
