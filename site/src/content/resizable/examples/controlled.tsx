import {
	Resizable,
	ResizableHandle,
	ResizablePanel,
} from '@celados/glaze/resizable'
import { colors, shape } from '@celados/glaze/tokens.stylex'
import * as stylex from '@stylexjs/stylex'
import { createSignal } from 'solid-js'

const s = stylex.create({
	stack: {
		display: 'flex',
		flexDirection: 'column',
		gap: 12,
		width: 420,
		maxWidth: '100%',
	},
	split: {
		height: 180,
		overflow: 'hidden',
		borderRadius: shape.panel,
		backgroundColor: colors.muted,
		color: colors.foreground,
	},
	panel: { padding: 16, overflow: 'hidden' },
	editor: { backgroundColor: colors.card },
	readout: {
		color: colors.mutedForeground,
		fontVariantNumeric: 'tabular-nums',
	},
})

export default function ResizableControlled() {
	const [layout, setLayout] = createSignal([32, 68])
	return (
		<div {...stylex.attrs(s.stack)}>
			<Resizable
				styles={s.split}
				layout={layout()}
				onLayoutChange={(next) => setLayout(next)}
			>
				<ResizablePanel id="files" minSize={20} collapsible styles={s.panel}>
					Files
				</ResizablePanel>
				<ResizableHandle aria-label="Resize files" />
				<ResizablePanel id="editor" minSize={30} styles={[s.panel, s.editor]}>
					Editor
				</ResizablePanel>
			</Resizable>
			<span {...stylex.attrs(s.readout)}>
				Files {Math.round(layout()[0]!)}% · Editor {Math.round(layout()[1]!)}%
			</span>
		</div>
	)
}
