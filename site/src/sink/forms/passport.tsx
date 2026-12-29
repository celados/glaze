import { Field, FieldDescription, FieldLabel } from '@celados/glaze/field'
import { FileInput } from '@celados/glaze/file-input'
import * as stylex from '@stylexjs/stylex'

const s = stylex.create({ root: { width: '100%', maxWidth: 262 } })

/** A drop zone that takes one scan: an image or a PDF up to 10 MB. */
export default function Passport() {
	return (
		<Field styles={s.root}>
			<FieldLabel>Passport photo page</FieldLabel>
			<FileInput
				name="passport"
				accept={['image/*', '.pdf']}
				maxSize={10_000_000}
				heading="Drop a scan here"
				triggerLabel="Browse"
				listLabel="Passport scan"
				size="compact"
			/>
			<FieldDescription>JPG, PNG or PDF, up to 10 MB.</FieldDescription>
		</Field>
	)
}
