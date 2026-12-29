import { FileInput } from '@celados/glaze/file-input'
import * as stylex from '@stylexjs/stylex'

const s = stylex.create({ column: { width: 400, maxWidth: '100%' } })

export default function FileInputSingle() {
	return (
		<div {...stylex.props(s.column)}>
			<FileInput
				accept=".pdf,.doc,.docx"
				heading="Drop your résumé"
				hint="PDF or Word."
				triggerLabel="Choose file"
				listLabel="Résumé"
			/>
		</div>
	)
}
