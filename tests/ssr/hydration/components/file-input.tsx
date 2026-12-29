import { createSignal } from 'solid-js'

import { FileInput } from '../../../../src/components/file-input'

export const claim = '[data-slot^="file-input"]'

export function Fixture() {
	const [files, setFiles] = createSignal<File[]>([])
	return (
		<section data-testid="file-inputs">
			<form>
				<FileInput
					multiple
					name="attachments"
					value={files()}
					onValueChange={(next) => setFiles(next)}
				/>
			</form>
			<output data-testid="file-input-value">
				{files()
					.map((file) => file.name)
					.join(', ') || 'none'}
			</output>
		</section>
	)
}
