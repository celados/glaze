import { fileInputStyle } from '@celados/glaze/stylex/file-input'
import * as stylex from '@stylexjs/stylex'
import {
	FileInput,
	FileInputDropzone,
	FileInputItem,
	FileInputItemRemove,
	FileInputList,
	FileInputTrigger,
	formatFileSize,
	type FileInputItemState,
} from '@ui-sdk/solid/file-input'

import { FileInput as GlazeFileInput } from '../../src/components/file-input'
import { IconFile, IconPaperclip, IconX } from '../../src/components/icons'
import { size } from '../../src/styles/tokens.stylex'

// "Composed from the layers": a file input built the way an app builds its
// own, from the public layers only (docs/ui-sdk-migration/utilisation-layer.md):
// UI SDK's parts (`primitives/file-input`) and the look (`stylex/file-input`),
// here as a compact attach row with the list above it. The pre-bound one sits
// beside it; tests/storybook/file-input.spec.ts checks that both behave alike.

const s = stylex.create({
	row: {
		display: 'grid',
		gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
		alignItems: 'flex-start',
		gap: size.gap,
	},
	compact: { flexDirection: 'row', paddingBlock: 8, gap: 8 },
	flat: { marginTop: 0, marginBottom: 0 },
})

export function FileInputComposed() {
	const f = fileInputStyle()
	return (
		<div {...stylex.props(s.row)}>
			<FileInput multiple {...f.root()}>
				<FileInputList aria-label="Composed files" {...f.list()}>
					<FileInputItem {...f.item()}>
						{(state: FileInputItemState) => (
							<>
								<IconFile aria-hidden="true" {...f.itemGlyph()} />
								<span {...f.name()}>{state.file.name}</span>
								<span {...f.fileSize()}>{formatFileSize(state.file.size)}</span>
								<FileInputItemRemove {...f.remove()}>
									<IconX aria-hidden="true" {...f.removeIcon()} />
								</FileInputItemRemove>
							</>
						)}
					</FileInputItem>
				</FileInputList>
				<FileInputDropzone {...f.dropzone(s.compact)}>
					<IconPaperclip aria-hidden="true" {...f.glyph(s.flat)} />
					<span {...f.hint()}>Drop files to attach</span>
					<FileInputTrigger {...f.trigger(s.flat)}>
						Attach composed
					</FileInputTrigger>
				</FileInputDropzone>
			</FileInput>
			<GlazeFileInput
				multiple
				triggerLabel="Attach pre-bound"
				listLabel="Pre-bound files"
			/>
		</div>
	)
}
