import { FileInput, type FileRejection } from '@celados/glaze/file-input'
import { colors, typography } from '@celados/glaze/tokens.stylex'
import * as stylex from '@stylexjs/stylex'
import { createSignal, For } from 'solid-js'

const s = stylex.create({
	column: {
		width: 400,
		maxWidth: '100%',
		display: 'flex',
		flexDirection: 'column',
		gap: 12,
	},
	note: {
		margin: 0,
		paddingInlineStart: 16,
		color: colors.mutedForeground,
		fontSize: typography.fontSize3,
	},
})

export default function FileInputLimits() {
	const [rejected, setRejected] = createSignal<FileRejection[]>([])
	return (
		<div {...stylex.props(s.column)}>
			<FileInput
				multiple
				accept="image/*"
				maxSize={1_000_000}
				maxFiles={2}
				heading="Drop up to 2 images"
				hint="PNG, JPG or GIF, up to 1 MB each."
				onReject={setRejected}
			/>
			<ul {...stylex.props(s.note)}>
				<For each={rejected()}>
					{(rejection) => (
						<li>
							{rejection.file.name}: {rejection.reasons.join(', ')}
						</li>
					)}
				</For>
			</ul>
		</div>
	)
}
