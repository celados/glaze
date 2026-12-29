import { IconFolder, IconSearch, IconSettings } from '@celados/glaze/icons'
import {
	Resizable,
	ResizableHandle,
	ResizablePanel,
} from '@celados/glaze/resizable'
import { colors, shape } from '@celados/glaze/tokens.stylex'
import * as stylex from '@stylexjs/stylex'
import { For } from 'solid-js'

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
	sidebar: { overflow: 'hidden' },
	list: {
		display: 'flex',
		flexDirection: 'column',
		gap: 12,
		margin: 0,
		padding: 16,
		listStyle: 'none',
	},
	row: {
		display: 'flex',
		alignItems: 'center',
		// 16 + 16px icon + 16 = the 48px collapsed width: labels clip whole.
		gap: 16,
		whiteSpace: 'nowrap',
	},
	icon: { flexShrink: 0 },
	panel: { padding: 16, overflow: 'hidden', backgroundColor: colors.card },
})

const rows = [
	{ icon: IconFolder, label: 'Files' },
	{ icon: IconSearch, label: 'Search' },
	{ icon: IconSettings, label: 'Settings' },
]

export default function ResizableCollapsible() {
	return (
		<Resizable styles={s.split}>
			<ResizablePanel
				defaultSize={32}
				minSize={25}
				collapsible
				collapsedSize="48px"
				styles={s.sidebar}
			>
				<ul {...stylex.props(s.list)}>
					<For each={rows}>
						{(row) => (
							<li {...stylex.props(s.row)}>
								<row.icon
									size={16}
									aria-hidden="true"
									{...stylex.props(s.icon)}
								/>
								{row.label}
							</li>
						)}
					</For>
				</ul>
			</ResizablePanel>
			<ResizableHandle aria-label="Resize sidebar" />
			<ResizablePanel minSize={40} styles={s.panel}>
				README.md
			</ResizablePanel>
		</Resizable>
	)
}
