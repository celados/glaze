import { IconImage, IconMaximize2, IconPencilLine } from '@celados/glaze/icons'
import {
	Resizable,
	ResizableHandle,
	ResizablePanel,
} from '@celados/glaze/resizable'
import {
	brand,
	colors,
	font,
	shadows,
	shape,
	typography,
} from '@celados/glaze/tokens.stylex'
import * as stylex from '@stylexjs/stylex'

const s = stylex.create({
	split: {
		width: '100%',
		height: 172,
		overflow: 'hidden',
		borderRadius: shape.panel,
		backgroundColor: colors.card,
		boxShadow: shadows.shadow4,
	},
	panel: {
		display: 'flex',
		flexDirection: 'column',
		gap: 8,
		minWidth: 0,
		overflow: 'hidden',
		paddingBlock: 12,
		paddingInline: 10,
		boxSizing: 'border-box',
	},
	label: {
		fontSize: typography.fontSize2,
		fontVariationSettings: font.semibold,
		color: colors.mutedForeground,
		whiteSpace: 'nowrap',
	},
	layers: {
		display: 'flex',
		flexDirection: 'column',
		gap: 2,
		margin: 0,
		padding: 0,
		listStyle: 'none',
	},
	layer: {
		display: 'flex',
		alignItems: 'center',
		gap: 6,
		height: 24,
		paddingInline: 6,
		borderRadius: shape.small,
		fontSize: typography.fontSize3,
		whiteSpace: 'nowrap',
	},
	current: {
		backgroundColor: `color-mix(in oklab, ${brand.accent} 12%, transparent)`,
	},
	layerIcon: { flex: 'none', color: colors.mutedForeground },
	layerName: { minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis' },
	canvas: {
		alignItems: 'center',
		justifyContent: 'center',
		backgroundColor: colors.muted,
		backgroundImage: `radial-gradient(color-mix(in oklab, ${colors.cardForeground} 14%, transparent) 1px, transparent 1px)`,
		backgroundSize: '12px 12px',
	},
	board: {
		width: 'min(80%, 120px)',
		aspectRatio: '16 / 10',
		borderRadius: 4,
		backgroundColor: colors.card,
		boxShadow: `0 0 0 1.5px ${brand.accent}, ${shadows.shadow3}`,
	},
	props: { display: 'flex', flexDirection: 'column', gap: 6, margin: 0 },
	prop: {
		display: 'flex',
		alignItems: 'center',
		gap: 8,
		height: 26,
		paddingInline: 8,
		borderRadius: 7,
		backgroundColor: colors.muted,
	},
	dt: {
		fontFamily: font.mono,
		fontSize: typography.fontSize2,
		fontVariationSettings: font.semibold,
		lineHeight: 1,
		color: colors.mutedForeground,
	},
	dd: {
		margin: 0,
		fontFamily: font.mono,
		fontSize: typography.fontSize3,
		lineHeight: 1,
	},
})

/** Drag a divider to resize the panels beside it, or focus it and use the arrows. */
export default function SplitPanes() {
	return (
		<Resizable styles={s.split}>
			<ResizablePanel defaultSize={34} minSize={24} styles={s.panel}>
				<span {...stylex.props(s.label)}>Layers</span>
				<ul {...stylex.props(s.layers)}>
					<li {...stylex.props(s.layer, s.current)}>
						<IconMaximize2
							size={14}
							aria-hidden="true"
							{...stylex.props(s.layerIcon)}
						/>
						<span {...stylex.props(s.layerName)}>Page</span>
					</li>
					<li {...stylex.props(s.layer)}>
						<IconPencilLine
							size={14}
							aria-hidden="true"
							{...stylex.props(s.layerIcon)}
						/>
						<span {...stylex.props(s.layerName)}>Title</span>
					</li>
					<li {...stylex.props(s.layer)}>
						<IconImage
							size={14}
							aria-hidden="true"
							{...stylex.props(s.layerIcon)}
						/>
						<span {...stylex.props(s.layerName)}>Cover</span>
					</li>
				</ul>
			</ResizablePanel>
			<ResizableHandle aria-label="Resize layers" />
			<ResizablePanel
				defaultSize={30}
				minSize={20}
				styles={[s.panel, s.canvas]}
			>
				<span {...stylex.props(s.board)} />
			</ResizablePanel>
			<ResizableHandle aria-label="Resize inspector" />
			<ResizablePanel defaultSize={36} minSize={26} styles={s.panel}>
				<span {...stylex.props(s.label)}>Inspector</span>
				<dl {...stylex.props(s.props)}>
					<div {...stylex.props(s.prop)}>
						<dt {...stylex.props(s.dt)}>W</dt>
						<dd {...stylex.props(s.dd)}>1440</dd>
					</div>
					<div {...stylex.props(s.prop)}>
						<dt {...stylex.props(s.dt)}>H</dt>
						<dd {...stylex.props(s.dd)}>900</dd>
					</div>
				</dl>
			</ResizablePanel>
		</Resizable>
	)
}
