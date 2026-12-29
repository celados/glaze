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
		height: 240,
		overflow: 'hidden',
		borderRadius: shape.panel,
		backgroundColor: colors.muted,
		color: colors.foreground,
	},
	panel: { padding: 16, overflow: 'hidden' },
	editor: { backgroundColor: colors.card },
})

export default function ResizableVertical() {
	return (
		<Resizable orientation="vertical" styles={s.split}>
			<ResizablePanel
				defaultSize={60}
				minSize={30}
				styles={[s.panel, s.editor]}
			>
				Editor
			</ResizablePanel>
			<ResizableHandle aria-label="Resize editor" />
			<ResizablePanel minSize={20} styles={s.panel}>
				Terminal
			</ResizablePanel>
		</Resizable>
	)
}
