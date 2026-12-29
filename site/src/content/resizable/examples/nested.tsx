import {
	Resizable,
	ResizableHandle,
	ResizablePanel,
} from '@celados/glaze/resizable'
import { colors, shape } from '@celados/glaze/tokens.stylex'
import * as stylex from '@stylexjs/stylex'

const s = stylex.create({
	split: {
		width: 480,
		maxWidth: '100%',
		height: 260,
		overflow: 'hidden',
		borderRadius: shape.panel,
		backgroundColor: colors.muted,
		color: colors.foreground,
	},
	inner: { height: '100%' },
	panel: { padding: 16, overflow: 'hidden' },
	editor: { backgroundColor: colors.card },
	hint: { display: 'block', marginTop: 4, color: colors.mutedForeground },
})

export default function ResizableNested() {
	return (
		<Resizable styles={s.split}>
			<ResizablePanel defaultSize={30} minSize={20} styles={s.panel}>
				Files
			</ResizablePanel>
			<ResizableHandle aria-label="Resize files" />
			<ResizablePanel minSize={40}>
				<Resizable orientation="vertical" styles={s.inner}>
					<ResizablePanel
						defaultSize={60}
						minSize={30}
						styles={[s.panel, s.editor]}
					>
						page.tsx
						<span {...stylex.props(s.hint)}>Saved just now</span>
					</ResizablePanel>
					<ResizableHandle aria-label="Resize editor" />
					<ResizablePanel minSize={25} styles={s.panel}>
						Terminal
						<span {...stylex.props(s.hint)}>Ready on port 3000</span>
					</ResizablePanel>
				</Resizable>
			</ResizablePanel>
		</Resizable>
	)
}
