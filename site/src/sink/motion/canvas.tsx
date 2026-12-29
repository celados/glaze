import { IconMaximize2, IconZoomIn, IconZoomOut } from '@celados/glaze/icons'
import {
	brand,
	colors,
	font,
	motion,
	shadows,
	shape,
	typography,
} from '@celados/glaze/tokens.stylex'
import { dynamic } from '@solidjs/web'
import * as stylex from '@stylexjs/stylex'
import { For, Show } from 'solid-js'

import { curve, FlowParts, NODES, placed, portPoint } from './canvas-plan'

const candidate = ':is([data-connect="candidate"])'
const source = ':is([data-connect="source"])'
const target = ':is([data-connect="target"])'

const s = stylex.create({
	fill: {
		alignSelf: 'stretch',
		justifySelf: 'stretch',
		display: 'grid',
		minWidth: 0,
		minHeight: 0,
		marginTop: -10,
		marginInline: -10,
	},
	frame: { position: 'relative', minHeight: 0, containerType: 'inline-size' },
	flow: {
		position: 'absolute',
		inset: 0,
		overflow: 'clip',
		borderRadius: shape.panel,
		boxShadow: {
			default: `inset 0 0 0 1px ${colors.border}`,
			':focus-visible': `inset 0 0 0 1px ${colors.border}, inset 0 0 0 3px ${brand.focusRing}`,
		},
		cursor: { default: 'grab', ':active': 'grabbing' },
		touchAction: 'none',
		userSelect: 'none',
		outline: 'none',
	},
	edges: {
		position: 'absolute',
		left: 0,
		top: 0,
		width: 1,
		height: 1,
		overflow: 'visible',
		pointerEvents: 'none',
		fill: 'none',
		stroke: colors.mutedForeground,
		strokeWidth: 2,
	},
	draft: { stroke: brand.accent, strokeDasharray: '6 5' },
	node: {
		position: 'absolute',
		display: 'flex',
		alignItems: 'center',
		gap: 10,
		paddingInline: '10px 14px',
		boxSizing: 'border-box',
		borderRadius: shape.container,
		backgroundColor: colors.card,
		boxShadow: {
			default: shadows.shadow4,
			':focus-visible': `${shadows.shadow4}, 0 0 0 2px ${brand.focusRing}`,
			':is([data-dragging])': `0 18px 36px -12px ${colors.scrim}, inset 0 0 0 1px ${brand.accent}`,
		},
		cursor: { default: 'grab', ':is([data-dragging])': 'grabbing' },
		zIndex: { default: null, ':is([data-dragging])': 2 },
		scale: { default: null, ':is([data-dragging])': 1.04 },
		outline: 'none',
		transitionProperty: 'box-shadow, scale',
		transitionDuration: motion.moderateSpringDuration,
		transitionTimingFunction: motion.moderateSpringEasing,
	},
	icon: {
		display: 'grid',
		placeItems: 'center',
		flex: 'none',
		width: 28,
		height: 28,
		borderRadius: shape.item,
		backgroundColor: brand.accent,
		color: brand.accentForeground,
	},
	text: { display: 'flex', flexDirection: 'column', minWidth: 0 },
	title: {
		overflow: 'hidden',
		fontSize: typography.fontSize4,
		fontVariationSettings: font.semibold,
		lineHeight: 1.3,
		textOverflow: 'ellipsis',
		whiteSpace: 'nowrap',
	},
	kind: {
		fontFamily: font.mono,
		fontSize: typography.fontSize2,
		lineHeight: 1.3,
		color: colors.mutedForeground,
	},
	port: {
		position: 'absolute',
		top: '50%',
		width: 14,
		height: 14,
		boxSizing: 'border-box',
		borderWidth: 2,
		borderStyle: 'solid',
		borderRadius: '50%',
		borderColor: {
			default: colors.mutedForeground,
			[candidate]: brand.accent,
			[source]: brand.accent,
			[target]: brand.accent,
			':hover': {
				default: null,
				'@media (hover: hover) and (pointer: fine)': brand.accent,
			},
		},
		backgroundColor: {
			default: colors.card,
			[source]: brand.accent,
			[target]: brand.accent,
		},
		scale: {
			default: null,
			[candidate]: 1.2,
			[source]: 1.3,
			[target]: 1.3,
			':hover': {
				default: null,
				'@media (hover: hover) and (pointer: fine)': 1.2,
			},
		},
		translate: '-50% -50%',
		cursor: 'crosshair',
		transitionProperty: 'scale, background-color, border-color',
		transitionDuration: motion.moderateDuration,
		// A larger hit area than the dot.
		'::before': {
			content: '""',
			position: 'absolute',
			inset: -8,
			borderRadius: '50%',
		},
	},
	in: { left: 0 },
	out: { left: '100%' },
	hint: {
		display: { default: null, '@container (max-width: 520px)': 'none' },
		position: 'absolute',
		left: 14,
		bottom: 12,
		margin: 0,
		fontFamily: font.mono,
		fontSize: typography.fontSize2,
		lineHeight: 1.3,
		color: colors.mutedForeground,
		pointerEvents: 'none',
	},
	tools: {
		position: 'absolute',
		right: 12,
		bottom: 10,
		display: 'flex',
		alignItems: 'center',
		gap: 2,
		padding: 3,
		borderRadius: 11,
		backgroundColor: colors.card,
		boxShadow: shadows.shadow4,
	},
	tool: {
		display: 'grid',
		placeItems: 'center',
		width: 28,
		height: 28,
		padding: 0,
		borderWidth: 0,
		borderRadius: shape.item,
		backgroundColor: {
			default: 'transparent',
			':hover': {
				default: 'transparent',
				'@media (hover: hover) and (pointer: fine)': colors.hover,
			},
		},
		color: {
			default: colors.mutedForeground,
			':hover': {
				default: colors.mutedForeground,
				'@media (hover: hover) and (pointer: fine)': colors.cardForeground,
			},
		},
		cursor: 'pointer',
		outlineWidth: { default: 0, ':focus-visible': 2 },
		outlineStyle: 'solid',
		outlineColor: brand.focusRing,
	},
	readout: {
		minWidth: 42,
		textAlign: 'center',
		fontFamily: font.mono,
		fontSize: typography.fontSize2,
		lineHeight: 1,
		color: colors.mutedForeground,
	},
})

/** Pan the empty canvas, wheel or the tools to zoom, drag nodes, drag from a port to connect; on a focused node, Alt + arrows move it and C connects. */
export default function FlowCanvas() {
	return (
		<div {...stylex.attrs(s.fill)}>
			<div {...stylex.attrs(s.frame)}>
				<FlowParts.Root {...stylex.attrs(s.flow)}>
					{(state) => {
						const at = () => placed(state.positions, state.moving)
						return (
							<>
								<FlowParts.World>
									<svg {...stylex.attrs(s.edges)} aria-hidden="true">
										<For each={state.edges}>
											{(edge) => (
												<path
													d={curve(
														portPoint(edge.from, at()),
														portPoint(edge.to, at()),
													)}
												/>
											)}
										</For>
										<Show when={state.connecting}>
											{(draft) => (
												<path
													{...stylex.attrs(s.draft)}
													d={curve(
														portPoint(draft().from, at()),
														draft().to
															? portPoint(draft().to!, at())
															: { x: draft().x, y: draft().y },
													)}
												/>
											)}
										</Show>
									</svg>
									<For each={Object.entries(NODES)}>
										{([key, node]) => {
											const Icon = dynamic(() => node.icon)
											return (
												<FlowParts.Node value={key} {...stylex.attrs(s.node)}>
													<span {...stylex.attrs(s.icon)}>
														<Icon size={16} aria-hidden="true" />
													</span>
													<span {...stylex.attrs(s.text)}>
														<span {...stylex.attrs(s.title)}>{node.title}</span>
														<span {...stylex.attrs(s.kind)}>{node.kind}</span>
													</span>
													<For each={node.ports}>
														{(side) => (
															<FlowParts.Port
																value={`${key}:${side}`}
																{...stylex.attrs(s.port, s[side])}
															/>
														)}
													</For>
												</FlowParts.Node>
											)
										}}
									</For>
								</FlowParts.World>
								<p {...stylex.attrs(s.hint)}>
									Drag from a port to connect · C on a node
								</p>
								<div {...stylex.attrs(s.tools)}>
									<FlowParts.Zoom value="out" {...stylex.attrs(s.tool)}>
										<IconZoomOut size={16} />
									</FlowParts.Zoom>
									<FlowParts.Readout {...stylex.attrs(s.readout)}>
										{(readout) => `${readout.percent}%`}
									</FlowParts.Readout>
									<FlowParts.Zoom value="in" {...stylex.attrs(s.tool)}>
										<IconZoomIn size={16} />
									</FlowParts.Zoom>
									<FlowParts.Zoom value="fit" {...stylex.attrs(s.tool)}>
										<IconMaximize2 size={16} />
									</FlowParts.Zoom>
								</div>
							</>
						)
					}}
				</FlowParts.Root>
			</div>
		</div>
	)
}
