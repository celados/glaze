import {
	Resizable,
	ResizableHandle,
	ResizablePanel,
} from '@celados/glaze/resizable'
import { colors, shape } from '@celados/glaze/tokens.stylex'
import * as stylex from '@stylexjs/stylex'

const s = stylex.create({
	split: {
		width: 420,
		maxWidth: '100%',
		height: 180,
		overflow: 'hidden',
		borderRadius: shape.panel,
		backgroundColor: colors.muted,
		color: colors.foreground,
	},
	panel: { padding: 16, overflow: 'hidden' },
	editor: { backgroundColor: colors.card },
})

export default function ResizableBasic() {
	return (
		<Resizable styles={s.split}>
			<ResizablePanel defaultSize={35} minSize={20} styles={s.panel}>
				Files
			</ResizablePanel>
			<ResizableHandle aria-label="Resize files" />
			<ResizablePanel minSize={40} styles={[s.panel, s.editor]}>
				Editor
			</ResizablePanel>
		</Resizable>
	)
}
