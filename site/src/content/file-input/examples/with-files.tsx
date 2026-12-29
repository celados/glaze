import { FileInput } from '@celados/glaze/file-input'
import * as stylex from '@stylexjs/stylex'

const s = stylex.create({ column: { width: 400, maxWidth: '100%' } })

const sample = (name: string, bytes: number, type: string) =>
	new File([new Uint8Array(bytes)], name, { type })

export default function FileInputWithFiles() {
	return (
		<div {...stylex.props(s.column)}>
			<FileInput
				multiple
				defaultValue={[
					sample('quarterly-report.pdf', 248_000, 'application/pdf'),
					sample('team-photo.jpg', 1_820_000, 'image/jpeg'),
					sample('notes.txt', 1_200, 'text/plain'),
					sample(
						'archive-with-a-very-long-name-that-truncates.zip',
						9_400_000,
						'application/zip',
					),
				]}
			/>
		</div>
	)
}
