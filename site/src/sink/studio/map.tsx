import {
	IconEarth,
	IconMaximize2,
	IconTarget,
	IconZoomIn,
	IconZoomOut,
} from '@celados/glaze/icons'
import { button } from '@celados/glaze/stylex/button'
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
import { For, Show } from 'solid-js'

import { MapParts, SIGHTS } from './map-plan'

const farPin =
	':is([data-far] *):not([aria-pressed="true"]):not(:focus-visible)'
const farRest = ':is([data-far] [aria-pressed="false"]:not(:focus-visible) *)'
const narrow = '@container (max-width: 420px)'
const canHover = '@media (hover: hover) and (pointer: fine)'

const s = stylex.create({
	map: {
		containerType: 'inline-size',
		alignSelf: 'stretch',
		justifySelf: 'stretch',
		minWidth: 0,
	},
	frame: {
		width: '100%',
		height: '100%',
		borderRadius: shape.panel,
		backgroundColor: colors.muted,
		boxShadow: `inset 0 0 0 1px ${colors.border}`,
		cursor: { default: 'grab', ':active': 'grabbing' },
		outlineWidth: { default: 0, ':focus-visible': 2 },
		outlineStyle: 'solid',
		outlineColor: brand.focusRing,
		outlineOffset: 2,
	},
	world: {
		willChange: 'transform',
		transitionProperty: { default: null, ':is([data-glide] *)': 'transform' },
		transitionDuration: '460ms',
		transitionTimingFunction: 'cubic-bezier(0.22, 1, 0.36, 1)',
	},
	art: { display: 'block', pointerEvents: 'none' },
	land: { fill: colors.muted },
	hill: {
		fill: `color-mix(in oklab, ${success.primary} 16%, ${colors.muted})`,
	},
	park: {
		fill: `color-mix(in oklab, ${success.primary} 26%, ${colors.muted})`,
	},
	block: {
		fill: `color-mix(in oklab, ${colors.cardForeground} 5%, ${colors.muted})`,
	},
	label: {
		fontFamily: font.sans,
		fontStyle: 'italic',
		fontSize: 21,
		fill: colors.mutedForeground,
		letterSpacing: '0.02em',
	},
	avenue: {
		stroke: colors.card,
		strokeWidth: 7,
		strokeLinecap: 'round',
	},
	river: {
		fill: 'none',
		stroke: `color-mix(in oklab, ${info.primary} 40%, ${colors.muted})`,
		strokeWidth: 12,
		strokeLinecap: 'round',
	},
	riverWide: { strokeWidth: 18 },
	anchor: {
		position: 'absolute',
		width: 0,
		height: 0,
		scale: 'calc(1 / var(--canvas-zoom, 1))',
		transformOrigin: '0 0',
	},
	pin: {
		position: 'absolute',
		left: 0,
		bottom: 7,
		display: 'inline-flex',
		alignItems: 'center',
		gap: 6,
		height: 26,
		paddingBlock: 0,
		paddingInlineStart: 8,
		paddingInlineEnd: { default: 10, [farPin]: 8 },
		borderWidth: 0,
		borderRadius: shape.round,
		backgroundColor: {
			default: colors.card,
			':is([aria-pressed="true"])': colors.cardForeground,
		},
		color: {
			default: colors.cardForeground,
			':is([aria-pressed="true"])': colors.card,
		},
		boxShadow: `0 1px 2px ${colors.scrim}, 0 6px 14px -8px ${colors.scrim}`,
		fontFamily: font.sans,
		fontSize: typography.fontSize3,
		fontVariationSettings: font.semibold,
		lineHeight: 1,
		whiteSpace: 'nowrap',
		cursor: 'pointer',
		translate: '-50% 0',
		transform: {
			default: null,
			':hover': { default: null, [canHover]: 'translateY(-2px)' },
		},
		transitionProperty: 'background-color, color, transform',
		transitionDuration: motion.moderateDuration,
		outlineWidth: { default: 0, ':focus-visible': 2 },
		outlineStyle: 'solid',
		outlineColor: brand.focusRing,
		outlineOffset: 2,
	},
	pinTip: {
		position: 'absolute',
		top: '100%',
		left: '50%',
		width: 8,
		height: 8,
		borderRadius: 1,
		backgroundColor: 'inherit',
		translate: '-50% -55%',
		rotate: '45deg',
	},
	dot: {
		position: 'relative',
		zIndex: 1,
		flex: 'none',
		width: 10,
		height: 10,
		borderRadius: shape.round,
		backgroundColor: 'var(--pin-kind)',
		boxShadow:
			'0 0 0 2.5px color-mix(in oklab, var(--pin-kind) 24%, transparent)',
	},
	temple: { '--pin-kind': danger.primary },
	market: { '--pin-kind': warning.primary },
	nature: { '--pin-kind': success.primary },
	street: { '--pin-kind': info.primary },
	pinName: {
		position: 'relative',
		zIndex: 1,
		display: { default: null, [farRest]: 'none' },
	},
	chrome: {
		position: 'absolute',
		zIndex: 2,
		borderRadius: shape.container,
		backgroundColor: `color-mix(in oklab, ${colors.card} 88%, transparent)`,
		boxShadow: `0 0 0 1px ${colors.border}, 0 6px 18px -10px ${colors.scrim}`,
		backdropFilter: 'blur(10px) saturate(1.4)',
		cursor: 'default',
	},
	title: {
		top: 12,
		left: 12,
		display: { default: 'flex', [narrow]: 'none' },
		alignItems: 'center',
		gap: 8,
		height: 34,
		paddingInlineStart: 10,
		paddingInlineEnd: 12,
		fontSize: typography.fontSize4,
		fontVariationSettings: font.semibold,
	},
	titleIcon: { color: brand.accent },
	sub: {
		fontFamily: font.mono,
		fontSize: typography.fontSize3,
		color: colors.mutedForeground,
	},
	tools: {
		top: 12,
		right: 12,
		display: 'flex',
		gap: 2,
		padding: 3,
	},
	badge: {
		minWidth: 18,
		height: 18,
		paddingInline: 5,
		borderRadius: shape.round,
		backgroundColor: colors.cardForeground,
		color: colors.card,
		fontFamily: font.mono,
		fontSize: typography.fontSize2,
		lineHeight: '18px',
		textAlign: 'center',
	},
	status: {
		bottom: 12,
		left: 12,
		display: 'flex',
		alignItems: 'center',
		height: 34,
		margin: 0,
		paddingInline: 12,
		fontSize: typography.fontSize3,
		color: colors.mutedForeground,
		whiteSpace: 'nowrap',
	},
	esc: { display: { default: null, [narrow]: 'none' } },
	zoom: {
		right: 12,
		bottom: 12,
		display: 'flex',
		alignItems: 'center',
		padding: 3,
	},
	percent: {
		'::after': {
			content: 'attr(data-zoom)',
			display: 'inline-block',
			minWidth: 44,
			fontFamily: font.mono,
			fontSize: typography.fontSize3,
			lineHeight: 1,
			textAlign: 'center',
			color: colors.mutedForeground,
		},
	},
})

const kinds = {
	temple: s.temple,
	market: s.market,
	nature: s.nature,
	street: s.street,
}

/** The art runs far past the sights, so a fit never shows the canvas edge. */
function MapArt() {
	return (
		<svg
			{...stylex.props(s.art)}
			width={2600}
			height={2000}
			viewBox="-850 -650 2600 2000"
			style={{ position: 'absolute', left: '-850px', top: '-650px' }}
			aria-hidden="true"
		>
			<defs>
				<pattern
					id="st-map-blocks"
					width="40"
					height="40"
					patternUnits="userSpaceOnUse"
					x="296"
					y="112"
				>
					<rect
						x="3"
						y="3"
						width="34"
						height="34"
						rx="2"
						{...stylex.props(s.block)}
					/>
				</pattern>
			</defs>
			<rect
				x={-850}
				y={-650}
				width={2600}
				height={2000}
				{...stylex.props(s.land)}
			/>
			<path
				{...stylex.props(s.hill)}
				d="M-850 -650H1750V40C1500 70 1200 20 900 58S300 30 200 58 -300 30 -850 70Z"
			/>
			<path
				{...stylex.props(s.hill)}
				d="M-850 100C-200 140 60 160 170 260S120 420 150 520 90 700 -60 1350H-850Z"
			/>
			<path
				{...stylex.props(s.hill)}
				d="M1750 60C1100 100 840 160 846 300S800 460 842 560 860 760 1000 1350H1750Z"
			/>
			<rect
				x={296}
				y={112}
				width={484}
				height={540}
				fill="url(#st-map-blocks)"
			/>
			<g {...stylex.props(s.avenue)}>
				<line x1={296} y1={352} x2={780} y2={352} />
				<line x1={516} y1={112} x2={516} y2={652} />
				<line x1={436} y1={112} x2={436} y2={652} />
				<line x1={296} y1={192} x2={780} y2={192} />
			</g>
			<rect
				{...stylex.props(s.park)}
				x={482}
				y={150}
				width={84}
				height={104}
				rx={6}
			/>
			<path
				{...stylex.props(s.river)}
				d="M612 -650C600 120 628 210 616 320S640 520 628 1350"
			/>
			<path
				{...stylex.props(s.river, s.riverWide)}
				d="M-400 -100C0 100 90 230 150 380S220 560 300 1350"
			/>
			<text
				{...stylex.props(s.label)}
				x={600}
				y={560}
				transform="rotate(-86 600 560)"
			>
				Kamo River
			</text>
			<text {...stylex.props(s.label)} x={10} y={430}>
				Arashiyama
			</text>
			<text
				{...stylex.props(s.label)}
				x={872}
				y={250}
				transform="rotate(90 872 250)"
			>
				Higashiyama
			</text>
		</svg>
	)
}

/** Drag or arrow to pan, wheel or +/- to zoom; Shift+1 fits all, Shift+2 the picks, Esc clears. */
export default function SightMap() {
	return (
		<MapParts.Root {...stylex.props(s.map)}>
			{(state) => (
				<MapParts.Frame aria-label="Sights map" {...stylex.props(s.frame)}>
					<MapParts.World {...stylex.props(s.world)}>
						<MapArt />
						<For each={SIGHTS}>
							{(sight) => (
								<div
									{...stylex.props(s.anchor)}
									style={{ left: `${sight.x}px`, top: `${sight.y}px` }}
								>
									<MapParts.Sight
										value={sight.key}
										data-kind={sight.kind}
										{...stylex.props(s.pin, kinds[sight.kind])}
									>
										<span {...stylex.props(s.pinTip)} aria-hidden="true" />
										<span {...stylex.props(s.dot)} aria-hidden="true" />
										<span {...stylex.props(s.pinName)}>{sight.name}</span>
									</MapParts.Sight>
								</div>
							)}
						</For>
					</MapParts.World>
					<div {...stylex.props(s.chrome, s.title)}>
						<IconEarth
							size={16}
							aria-hidden="true"
							{...stylex.props(s.titleIcon)}
						/>
						<span>Day 3</span>
						<span {...stylex.props(s.sub)}>{SIGHTS.length} sights</span>
					</div>
					<div
						{...stylex.props(s.chrome, s.tools)}
						role="toolbar"
						aria-label="View"
					>
						<MapParts.Action
							value="fit"
							title="Fit all (Shift+1)"
							{...button({
								variant: 'ghost',
								size: 'compact',
								leadingIcon: true,
							})}
						>
							<IconMaximize2 size={16} aria-hidden="true" />
							Fit all
						</MapParts.Action>
						<MapParts.Action
							value="selection"
							title="Zoom to selection (Shift+2)"
							{...button({
								variant: 'ghost',
								size: 'compact',
								leadingIcon: true,
							})}
						>
							<IconTarget size={16} aria-hidden="true" />
							Selection
							<Show when={state.selected.length > 0}>
								<span {...stylex.props(s.badge)}>{state.selected.length}</span>
							</Show>
						</MapParts.Action>
					</div>
					<p {...stylex.props(s.chrome, s.status)}>
						<Show
							when={state.selected.length}
							fallback="Click sights to select"
						>
							{state.selected.length} selected
							<span {...stylex.props(s.esc)}>{' · Esc clears'}</span>
						</Show>
					</p>
					<div
						{...stylex.props(s.chrome, s.zoom)}
						role="group"
						aria-label="Zoom"
					>
						<MapParts.Action
							value="out"
							aria-label="Zoom out"
							{...button({ variant: 'ghost', size: 'compact', iconOnly: true })}
						>
							<IconZoomOut size={16} aria-hidden="true" />
						</MapParts.Action>
						<MapParts.Zoom {...stylex.props(s.percent)} />
						<MapParts.Action
							value="in"
							aria-label="Zoom in"
							{...button({ variant: 'ghost', size: 'compact', iconOnly: true })}
						>
							<IconZoomIn size={16} aria-hidden="true" />
						</MapParts.Action>
					</div>
				</MapParts.Frame>
			)}
		</MapParts.Root>
	)
}
