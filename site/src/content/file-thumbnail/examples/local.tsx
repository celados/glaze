import { FileThumbnail } from '@celados/glaze/file-thumbnail'
import { createSignal, For } from 'solid-js'

export default function FileThumbnailLocal() {
	const [files, setFiles] = createSignal<File[]>([])
	return (
		<div style={{ display: 'grid', gap: '16px', 'justify-items': 'center' }}>
			<input
				type="file"
				multiple
				accept="image/*,application/pdf"
				onChange={(event) => setFiles([...(event.currentTarget.files ?? [])])}
			/>
			<div style={{ display: 'flex', gap: '8px', 'flex-wrap': 'wrap' }}>
				<For each={files()}>
					{(file) => <FileThumbnail file={file} size={64} />}
				</For>
			</div>
		</div>
	)
}
