import type { JSX } from '@solidjs/web'

import { button } from '@celados/glaze/stylex/button'
import { toSolid } from '@celados/glaze/stylex/compose'
import * as stylex from '@stylexjs/stylex'
import { Show } from 'solid-js'

import { danger, success } from '../../src/styles/status.stylex'
import { colors, font, shape } from '../../src/styles/tokens.stylex'

const stage = stylex.create({
	page: {
		boxSizing: 'border-box',
		marginInline: 'auto',
		maxWidth: 880,
		padding: 24,
		width: '100%',
	},
	narrow: {
		maxWidth: 560,
	},
	header: {
		alignItems: 'center',
		display: 'flex',
		flexWrap: 'wrap',
		gap: 12,
		justifyContent: 'space-between',
		marginBottom: 16,
	},
	titleGroup: {
		display: 'flex',
		flexDirection: 'column',
		gap: 2,
	},
	title: {
		color: colors.foreground,
		fontFamily: font.sans,
		fontSize: 15,
		fontWeight: 600,
		lineHeight: '20px',
		margin: 0,
	},
	subtitle: {
		color: colors.mutedForeground,
		fontFamily: font.sans,
		fontSize: 13,
		lineHeight: '18px',
		margin: 0,
	},
	actions: {
		alignItems: 'center',
		display: 'flex',
		flexWrap: 'wrap',
		gap: 8,
	},
	centered: {
		alignItems: 'center',
		display: 'flex',
		justifyContent: 'center',
		width: '100%',
	},
	split: {
		alignItems: 'flex-start',
		display: 'flex',
		gap: 28,
		width: '100%',
	},
	splitMain: {
		flex: 1,
		minWidth: 0,
	},
	splitSide: {
		flexShrink: 0,
		width: 200,
	},
	stack: {
		display: 'flex',
		flexDirection: 'column',
		gap: 12,
		width: '100%',
	},
	badge: {
		backgroundColor: colors.card,
		borderColor: colors.border,
		borderRadius: shape.item,
		borderStyle: 'solid',
		borderWidth: 1,
		color: colors.foreground,
		fontFamily: font.sans,
		fontSize: 12,
		fontVariantNumeric: 'tabular-nums',
		lineHeight: '16px',
		paddingBlock: 5,
		paddingInline: 10,
		pointerEvents: 'none',
		position: 'absolute',
		right: 12,
		top: 8,
		zIndex: 20,
	},
	badgeBottom: {
		bottom: 8,
		top: 'auto',
	},
	badgeMuted: {
		color: colors.mutedForeground,
		marginRight: 6,
	},
	statHeader: {
		alignItems: 'baseline',
		display: 'flex',
		flexWrap: 'wrap',
		gap: 12,
		justifyContent: 'space-between',
		marginBottom: 12,
	},
	statLeft: {
		alignItems: 'baseline',
		display: 'flex',
		flexWrap: 'wrap',
		gap: 8,
	},
	statValue: {
		color: colors.foreground,
		fontFamily: font.sans,
		fontSize: 28,
		fontVariantNumeric: 'tabular-nums',
		fontWeight: 600,
		letterSpacing: '-0.02em',
		lineHeight: '32px',
	},
	statUnit: {
		color: colors.mutedForeground,
		fontFamily: font.sans,
		fontSize: 14,
		lineHeight: '20px',
	},
	statDeltaUp: {
		color: success.text,
		fontFamily: font.sans,
		fontSize: 13,
		fontVariantNumeric: 'tabular-nums',
		fontWeight: 500,
		lineHeight: '18px',
	},
	statDeltaDown: {
		color: danger.text,
		fontFamily: font.sans,
		fontSize: 13,
		fontVariantNumeric: 'tabular-nums',
		fontWeight: 500,
		lineHeight: '18px',
	},
	statRange: {
		color: colors.mutedForeground,
		fontFamily: font.sans,
		fontSize: 12,
		fontVariantNumeric: 'tabular-nums',
		lineHeight: '16px',
	},
})

export function ChartStage(props: {
	readonly title?: string
	readonly subtitle?: string
	readonly actions?: JSX.Element
	readonly narrow?: boolean
	readonly centered?: boolean
	readonly children: JSX.Element
}) {
	return (
		<div {...toSolid(stylex.props(stage.page, props.narrow && stage.narrow))}>
			<Show when={props.title || props.subtitle || props.actions}>
				<div {...toSolid(stylex.props(stage.header))}>
					<Show when={props.title || props.subtitle}>
						<div {...toSolid(stylex.props(stage.titleGroup))}>
							<Show when={props.title}>
								<h2 {...toSolid(stylex.props(stage.title))}>{props.title}</h2>
							</Show>
							<Show when={props.subtitle}>
								<p {...toSolid(stylex.props(stage.subtitle))}>
									{props.subtitle}
								</p>
							</Show>
						</div>
					</Show>
					<Show when={props.actions}>
						<div {...toSolid(stylex.props(stage.actions))}>{props.actions}</div>
					</Show>
				</div>
			</Show>
			<div {...toSolid(stylex.props(props.centered && stage.centered))}>
				{props.children}
			</div>
		</div>
	)
}

export function ChartButton(props: {
	readonly label: string
	readonly pressed?: boolean
	readonly onClick: () => void
}) {
	const attrs = () =>
		button({
			variant: props.pressed ? 'primary' : 'secondary',
			size: 'compact',
		})
	return (
		<button
			{...attrs()}
			aria-pressed={
				props.pressed === undefined
					? undefined
					: props.pressed
						? 'true'
						: 'false'
			}
			onClick={() => props.onClick()}
			type="button"
		>
			{props.label}
		</button>
	)
}

export function ChartSplit(props: {
	readonly side: JSX.Element
	readonly children: JSX.Element
}) {
	return (
		<div {...toSolid(stylex.props(stage.split))}>
			<div {...toSolid(stylex.props(stage.splitMain))}>{props.children}</div>
			<div {...toSolid(stylex.props(stage.splitSide))}>{props.side}</div>
		</div>
	)
}

export function ChartStack(props: { readonly children: JSX.Element }) {
	return <div {...toSolid(stylex.props(stage.stack))}>{props.children}</div>
}

export function OverlayBadge(props: {
	readonly label: string
	readonly value: string
	readonly position?: 'top' | 'bottom'
}) {
	return (
		<div
			{...toSolid(
				stylex.props(
					stage.badge,
					props.position === 'bottom' && stage.badgeBottom,
				),
			)}
		>
			<span {...toSolid(stylex.props(stage.badgeMuted))}>{props.label}</span>
			<strong>{props.value}</strong>
		</div>
	)
}

export function SegmentStatsBar(props: {
	readonly value: string
	readonly unit: string
	readonly delta: string
	readonly positive: boolean
	readonly range: string
}) {
	return (
		<div {...toSolid(stylex.props(stage.statHeader))}>
			<div {...toSolid(stylex.props(stage.statLeft))}>
				<span {...toSolid(stylex.props(stage.statValue))}>{props.value}</span>
				<span {...toSolid(stylex.props(stage.statUnit))}>{props.unit}</span>
				<span
					{...toSolid(
						stylex.props(
							props.positive ? stage.statDeltaUp : stage.statDeltaDown,
						),
					)}
				>
					{props.delta}
				</span>
			</div>
			<span {...toSolid(stylex.props(stage.statRange))}>{props.range}</span>
		</div>
	)
}
