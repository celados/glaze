import {
	brand,
	colors,
	font,
	motion,
	shape,
	typography,
} from '@celados/glaze/tokens.stylex'
import {
	danger,
	info,
	success,
	warning,
} from '@celados/glaze/tokens/status.stylex'
import * as stylex from '@stylexjs/stylex'
import { For } from 'solid-js'

import {
	BayParts,
	cablePath,
	CHANNELS,
	jackAt,
	PORTS,
	SOURCES,
} from './bay-plan'
import { hardwareGround } from './shared'

const mic = ':is([data-source=mic], [data-source=mic] *)'
const gtr = ':is([data-source=gtr], [data-source=gtr] *)'
const bass = ':is([data-source=bass], [data-source=bass] *)'

const s = stylex.create({
	bay: {
		position: 'relative',
		flex: 'none',
		width: 236,
		height: 156,
		borderRadius: shape.container,
		backgroundColor: colors.card,
		boxShadow: `inset 0 0 0 1px ${colors.border}, 0 10px 22px -12px ${colors.scrim}`,
		color: colors.cardForeground,
		userSelect: 'none',
	},
	screw: {
		position: 'absolute',
		width: 7,
		height: 7,
		borderRadius: shape.round,
		backgroundColor: colors.border,
	},
	at: (top: string, left: string) => ({ top, left }),
	rail: {
		position: 'absolute',
		top: 12,
		insetInline: 24,
		display: 'flex',
		justifyContent: 'space-between',
		margin: 0,
		color: colors.mutedForeground,
		fontFamily: font.mono,
		fontSize: typography.fontSize2,
		lineHeight: 1,
		letterSpacing: '0.08em',
	},
	label: {
		fontFamily: font.mono,
		fontSize: typography.fontSize2,
		lineHeight: 1,
		letterSpacing: '0.08em',
	},
	source: {
		position: 'absolute',
		left: 14,
		display: 'flex',
		alignItems: 'center',
		gap: 7,
		width: 62,
		height: 24,
		paddingInline: 8,
		borderWidth: 0,
		borderRadius: shape.small,
		backgroundColor: colors.muted,
		color: colors.cardForeground,
		cursor: 'pointer',
		outline: 'none',
		outlineWidth: { default: 0, ':focus-visible': 2 },
		outlineStyle: 'solid',
		outlineColor: brand.focusRing,
		outlineOffset: 2,
	},
	top: (top: number) => ({ top }),
	swatch: {
		flex: 'none',
		width: 6,
		height: 6,
		borderRadius: shape.round,
	},
	cableColor: {
		backgroundColor: {
			default: null,
			[mic]: danger.primary,
			[gtr]: warning.primary,
			[bass]: info.primary,
		},
	},
	channel: {
		position: 'absolute',
		left: 166,
		display: 'flex',
		alignItems: 'center',
		gap: 8,
		height: 24,
		color: {
			default: colors.mutedForeground,
			':is([data-on])': colors.cardForeground,
		},
		whiteSpace: 'nowrap',
		transitionProperty: 'color',
		transitionDuration: motion.moderateDuration,
	},
	led: {
		width: 6,
		height: 6,
		borderRadius: shape.round,
		backgroundColor: {
			default: colors.border,
			':is([data-on] *)': success.primary,
		},
		boxShadow: {
			default: null,
			':is([data-on] *)': `0 0 7px ${success.primary}`,
		},
		transitionProperty: 'background-color, box-shadow',
		transitionDuration: motion.moderateDuration,
	},
	jack: {
		position: 'absolute',
		width: 20,
		height: 20,
		margin: '-10px 0 0 -10px',
		borderRadius: shape.round,
		backgroundImage: `radial-gradient(circle, ${colors.cardForeground} 0 4px, ${colors.border} 4.5px 5.5px, transparent 6px)`,
		backgroundColor: colors.muted,
		boxShadow: {
			default: `inset 0 0 0 1px ${colors.border}`,
			':is([data-connect=candidate])': `inset 0 0 0 1px ${colors.border}, 0 0 0 4px ${success.soft}`,
			':is([data-connect=target])': `inset 0 0 0 1px ${colors.border}, 0 0 0 4px ${success.primary}`,
		},
		cursor: 'crosshair',
		touchAction: 'none',
		transitionProperty: 'box-shadow',
		transitionDuration: motion.fastDuration,
	},
	cables: {
		position: 'absolute',
		inset: 0,
		width: '100%',
		height: '100%',
		overflow: 'visible',
		pointerEvents: 'none',
	},
	shadow: { filter: `drop-shadow(0 3px 2px ${colors.scrim})` },
	wire: {
		fill: 'none',
		strokeWidth: 5,
		strokeLinecap: 'round',
	},
	stroke: {
		stroke: {
			default: null,
			[mic]: danger.primary,
			[gtr]: warning.primary,
			[bass]: info.primary,
		},
	},
	shine: {
		fill: 'none',
		stroke: 'rgb(255 255 255 / 0.38)',
		strokeWidth: 1.4,
		strokeLinecap: 'round',
		translate: '0 -1.2px',
	},
	plugRing: { fill: colors.cardForeground, strokeWidth: 2.5 },
	plugCore: { fill: colors.muted },
	tip: { display: { default: 'none', ':is([data-source])': 'inline' } },
})

const screws = [
	['7px', '7px'],
	['7px', '222px'],
	['142px', '7px'],
	['142px', '222px'],
] as const

function Plug(props: { at: { x: number; y: number }; source: string }) {
	return (
		<g
			{...stylex.attrs(s.shadow)}
			data-source={props.source}
			transform={`translate(${props.at.x} ${props.at.y})`}
		>
			<circle r={7} {...stylex.attrs(s.plugRing, s.stroke)} />
			<circle r={3.2} {...stylex.attrs(s.plugCore)} />
		</g>
	)
}

/** Drag from a source jack into a channel; Enter on a source starts a keyboard patch. */
export default function PatchDemo() {
	return (
		<BayParts.Root {...stylex.attrs(...hardwareGround(), s.bay)}>
			{(state) => (
				<>
					<For each={screws}>
						{([top, left]) => (
							<span
								{...stylex.attrs(s.screw, s.at(top, left))}
								aria-hidden="true"
							/>
						)}
					</For>
					<p {...stylex.attrs(s.rail)} aria-hidden="true">
						<span>SOURCE</span>
						<span>CHANNEL</span>
					</p>
					<For each={SOURCES}>
						{(source, index) => (
							<BayParts.Source
								value={source}
								{...stylex.attrs(s.source, s.label, s.top(40 + index() * 38))}
							>
								<span
									{...stylex.attrs(s.swatch, s.cableColor)}
									aria-hidden="true"
								/>
								{PORTS[source].label}
							</BayParts.Source>
						)}
					</For>
					<For each={CHANNELS}>
						{(channel, index) => (
							<span
								{...stylex.attrs(s.channel, s.label, s.top(40 + index() * 38))}
								data-on={
									state.cables.some((cable) => cable.to === channel)
										? ''
										: undefined
								}
							>
								{PORTS[channel].label}
								<span {...stylex.attrs(s.led)} aria-hidden="true" />
							</span>
						)}
					</For>
					<For each={[...SOURCES, ...CHANNELS]}>
						{(port) => <BayParts.Jack value={port} {...stylex.attrs(s.jack)} />}
					</For>
					<svg {...stylex.attrs(s.cables)} aria-hidden="true">
						<For
							each={state.cables}
							keyed={(cable) => `${cable.from}-${cable.to}`}
						>
							{(cable) => (
								<g {...stylex.attrs(s.shadow)} data-source={cable().from}>
									<path
										{...stylex.attrs(s.wire, s.stroke)}
										d={cablePath(jackAt(cable().from), jackAt(cable().to))}
									/>
									<path
										{...stylex.attrs(s.shine)}
										d={cablePath(jackAt(cable().from), jackAt(cable().to))}
									/>
								</g>
							)}
						</For>
						<For
							each={state.cables}
							keyed={(cable) => `${cable.from}-${cable.to}`}
						>
							{(cable) => (
								<g>
									<Plug at={jackAt(cable().from)} source={cable().from} />
									<Plug at={jackAt(cable().to)} source={cable().from} />
								</g>
							)}
						</For>
						<BayParts.Draft {...stylex.attrs(s.shadow, s.wire, s.stroke)} />
						<BayParts.Tip {...stylex.attrs(s.shadow, s.tip)}>
							<circle r={7} {...stylex.attrs(s.plugRing, s.stroke)} />
							<circle r={3.2} {...stylex.attrs(s.plugCore)} />
						</BayParts.Tip>
					</svg>
				</>
			)}
		</BayParts.Root>
	)
}
