import { FileInput } from '@celados/glaze/file-input'
import * as stylex from '@stylexjs/stylex'
import { createSignal } from 'solid-js'

const s = stylex.create({ column: { width: 400, maxWidth: '100%' } })

export default function FileInputBasic() {
	const [files, setFiles] = createSignal<File[]>([])
	return (
		<div {...stylex.props(s.column)}>
			<FileInput
				multiple
				hint="Or paste them from your clipboard."
				value={files()}
				onValueChange={setFiles}
			/>
		</div>
	)
}
