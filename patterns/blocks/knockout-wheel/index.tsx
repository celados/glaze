import { IconShield } from '@celados/glaze/icons'
import { motion } from '@celados/glaze/motion'
import {
	ScrollArea,
	ScrollAreaContent,
	ScrollAreaScrollbar,
	ScrollAreaViewport,
} from '@celados/glaze/scroll-area'
import { Tooltip, TooltipContent, TooltipTrigger } from '@celados/glaze/tooltip'
import * as stylex from '@stylexjs/stylex'
import {
	createSignal,
	createMemo,
	createEffect,
	createUniqueId,
	For,
	Show,
} from 'solid-js'

import type { Round } from '../knockout-bracket/utils'

import {
	createHoverGesture,
	createTapGesture,
	attachCompactDismiss,
} from '../../shared/gestures'
import { attachKnockoutWheel, attachWheelCaption } from './motion'
import { wheelStyles as s } from './styles'
import {
	buildWheel,
	championPath,
	crestSrc,
	initials,
	keepTogether,
	wheelMatchLabel,
	pct,
	SIZE,
	CENTER,
	HUB_R,
	OUTER_R,
	INITIALS_MIN,
	TROPHY_PATH,
	TROPHY_SIZE,
	TROPHY_GOLD,
	TROPHY_GAP,
	type WheelNode,
} from './utils'
export type { Team, MatchSide, Match, Round } from '../knockout-bracket/utils'
export interface KnockoutWheelProps {
	rounds: Round[]
	initialRound?: number
	class?: string
}
function TeamMark(props: {
	node: WheelNode
	clipId: string
	lit: boolean
	dimmed: boolean
	loadFlag: boolean
}) {
	const [failed, setFailed] = createSignal<string | null>(null),
		src = () => {
			const resolved = props.node.team ? crestSrc(props.node.team) : null
			return resolved === failed() ? null : resolved
		},
		box = () =>
			props.node.team?.logo
				? {
						w: props.node.r * 1.44,
						h: props.node.r * 1.44,
						fit: 'xMidYMid meet' as const,
					}
				: {
						w: props.node.r * 2.68,
						h: props.node.r * 2,
						fit: 'xMidYMid slice' as const,
					}
	return (
		<>
			<circle
				cx={props.node.x}
				cy={props.node.y}
				r={props.node.r}
				{...stylex.props(s.card)}
			/>
			<g data-wheel-ink data-dimmed={props.dimmed ? 'true' : 'false'}>
				<Show
					when={src() != null && props.loadFlag && props.node.team}
					fallback={
						<Show
							when={props.node.team}
							fallback={
								<IconShield
									x={props.node.x - props.node.r * 0.7}
									y={props.node.y - props.node.r * 0.7}
									width={props.node.r * 1.4}
									height={props.node.r * 1.4}
									{...stylex.props(s.shield)}
								/>
							}
						>
							<text
								x={props.node.x}
								y={props.node.y}
								text-anchor="middle"
								dominant-baseline="central"
								font-size={String(Math.max(props.node.r * 0.8, INITIALS_MIN))}
								{...stylex.props(s.initials)}
							>
								{initials(props.node.team!.name)}
							</text>
						</Show>
					}
				>
					<clipPath id={props.clipId}>
						<circle cx={props.node.x} cy={props.node.y} r={props.node.r} />
					</clipPath>
					<image
						href={src()!}
						x={props.node.x - box().w / 2}
						y={props.node.y - box().h / 2}
						width={box().w}
						height={box().h}
						clip-path={`url(#${props.clipId})`}
						preserveAspectRatio={box().fit}
						onError={() => setFailed(src())}
					/>
				</Show>
			</g>
			<circle
				cx={props.node.x}
				cy={props.node.y}
				r={props.node.r}
				fill="none"
				stroke-width={props.lit ? 2 : 1}
				{...stylex.props(props.lit ? s.lit : s.stroke)}
			/>
		</>
	)
}
function Anchor(props: {
	node: WheelNode
	caption: string
	tabStop: boolean
	pinned: boolean
	canHover: boolean
	uid: string
	onHover: (id: string | null) => void
	onFocus: (id: string | null) => void
	onToggle: (id: string) => void
	onKey: (node: WheelNode, key: string) => void
}) {
	const tap = createTapGesture<boolean>(),
		hover = createHoverGesture()
	return (
		<div
			{...stylex.props(
				s.hitWrapper,
				s.box(
					pct(props.node.x - props.node.r),
					pct(props.node.y - props.node.r),
					pct(props.node.r * 2),
					pct(props.node.r * 2),
				),
			)}
		>
			{/* Hover shows the caption as a tooltip; without hover the tapped
			    caption below the mark shows it instead. */}
			<Tooltip type="label" disabled={!props.canHover}>
				<TooltipTrigger
					type="button"
					id={`${props.uid}-${props.node.id}`}
					data-wheel-anchor={props.node.id}
					tabindex={props.tabStop ? 0 : -1}
					aria-label={props.caption}
					onKeyDown={(event) => {
						tap.drop()
						if (!event.key.startsWith('Arrow')) return
						event.preventDefault()
						props.onKey(props.node, event.key)
					}}
					onFocus={() => props.onFocus(props.node.id)}
					onBlur={() => props.onFocus(null)}
					onPointerEnter={(event) => {
						if (hover.enter(event)) props.onHover(props.node.id)
					}}
					onPointerLeave={(event) => {
						if (hover.leave(event)) props.onHover(null)
					}}
					onPointerDown={(event) => tap.start(event, props.pinned)}
					onPointerCancel={tap.drop}
					onClick={(event) => {
						const gesture = tap.take()
						if (!gesture || gesture.pointerType === 'mouse') return
						props.onToggle(props.node.id)
						if (gesture.state) event.currentTarget.blur()
					}}
					{...stylex.props(s.hit)}
				/>
				<TooltipContent side="top" styles={s.tooltip}>
					{props.caption}
				</TooltipContent>
			</Tooltip>
		</div>
	)
}
export function KnockoutWheel(props: KnockoutWheelProps) {
	const uid = createUniqueId().replace(/:/g, ''),
		[hovered, setHovered] = createSignal<string | null>(null),
		[pinned, setPinned] = createSignal<string | null>(null),
		[focused, setFocused] = createSignal<string | null>(null),
		[canHover, setCanHover] = createSignal(false),
		[inView, setInView] = createSignal(false)
	let stage: HTMLElement | undefined
	const ref = motion((root) => {
		stage = root
		const stop = attachKnockoutWheel(root),
			media = matchMedia('(hover: hover) and (pointer: fine)'),
			policy = () => setCanHover(media.matches)
		media.addEventListener('change', policy)
		policy()
		const view = new IntersectionObserver(
			(entries) => {
				if (entries.some((entry) => entry.isIntersecting)) {
					setInView(true)
					view.disconnect()
				}
			},
			{ rootMargin: '300px' },
		)
		view.observe(root)
		return () => {
			stop()
			view.disconnect()
			media.removeEventListener('change', policy)
			stage = undefined
		}
	})
	const visible = createMemo(() =>
			props.rounds.slice(
				Math.min(
					Math.max(props.initialRound ?? 0, 0),
					Math.max(props.rounds.length - 1, 0),
				),
			),
		),
		layout = createMemo(() => buildWheel(visible())),
		winners = createMemo(() => championPath(visible())),
		active = () => hovered() ?? pinned() ?? focused(),
		activeNode = () => layout().nodes.find((node) => node.id === active()),
		lit = () => (activeNode() ? new Set([activeNode()!.id]) : winners()),
		tabStop = () => activeNode()?.id ?? layout().nodes[0]?.id
	const captions = createMemo(
		() =>
			new Map(
				layout().nodes.map((node) => [
					node.id,
					node.team == null
						? 'TBD'
						: node.round
							? `${keepTogether(node.round)} · ${node.label}`
							: node.team.name,
				]),
			),
	)
	const onKey = (node: WheelNode, key: string) => {
		const peers = layout()
				.nodes.filter((peer) => peer.depth === node.depth)
				.sort((a, b) => a.angle - b.angle),
			index = peers.findIndex((peer) => peer.id === node.id)
		const target =
			key === 'ArrowUp'
				? layout().nodes.find((peer) => peer.id === node.parentId)
				: key === 'ArrowDown'
					? layout().nodes.find((peer) => peer.parentId === node.id)
					: peers.length > 1
						? peers[
								(index + (key === 'ArrowRight' ? 1 : -1) + peers.length) %
									peers.length
							]
						: undefined
		if (target) document.getElementById(`${uid}-${target.id}`)?.focus()
	}
	const unpin = () => {
		setPinned(null)
		const focus = document.activeElement
		if (focus instanceof HTMLElement && stage?.contains(focus)) focus.blur()
	}
	createEffect(
		() => pinned(),
		(value) => {
			if (value === null || !stage) return
			return attachCompactDismiss(stage, unpin, true, (target) =>
				Boolean(stage?.contains(target) && target.closest('button')),
			)
		},
	)
	const tapped = () => (canHover() ? undefined : activeNode()),
		captionRef = motion(attachWheelCaption)
	return (
		<ScrollArea data-knockout-wheel styles={s.root} class={props.class}>
			<ScrollAreaViewport styles={s.viewport}>
				<ScrollAreaContent>
					<div ref={ref} {...stylex.props(s.stage)}>
						<svg
							viewBox={`0 0 ${SIZE} ${SIZE}`}
							role="img"
							aria-label={`Tournament wheel${layout().champion ? `, won by ${layout().champion!.name}` : ''}`}
							{...stylex.props(s.svg)}
						>
							<defs>
								<radialGradient id={`${uid}-glow`}>
									<stop
										offset="0%"
										stop-color={TROPHY_GOLD}
										stop-opacity=".14"
									/>
									<stop
										offset="45%"
										stop-color={TROPHY_GOLD}
										stop-opacity=".04"
									/>
									<stop
										offset="100%"
										stop-color={TROPHY_GOLD}
										stop-opacity="0"
									/>
								</radialGradient>
							</defs>
							<Show when={layout().champion}>
								<circle
									cx={CENTER}
									cy={CENTER}
									r={OUTER_R * 0.62}
									fill={`url(#${uid}-glow)`}
								/>
							</Show>
							<g>
								<For each={layout().links.map((link) => link.id)}>
									{(id) => {
										const link = () =>
											layout().links.find((item) => item.id === id)!
										return (
											<path
												data-wheel-link
												data-depth={link().depth}
												d={link().d}
												fill="none"
												{...stylex.props(s.link)}
											/>
										)
									}}
								</For>
							</g>
							<For each={layout().nodes.map((node) => node.id)}>
								{(id) => {
									const node = () =>
										layout().nodes.find((item) => item.id === id)!
									return (
										<g
											data-wheel-mark={id}
											data-depth={node().depth}
											style={{
												'transform-origin': `${node().x}px ${node().y}px`,
											}}
										>
											<Show when={node().depth === 0 && layout().champion}>
												<g
													transform={`translate(${CENTER - TROPHY_SIZE / 2}, ${CENTER - HUB_R - TROPHY_GAP - TROPHY_SIZE})`}
												>
													<path d={TROPHY_PATH} {...stylex.props(s.trophy)} />
												</g>
											</Show>
											<TeamMark
												node={node()}
												clipId={`${uid}-clip-${id}`}
												lit={lit().has(id)}
												dimmed={lit().size > 0 && !lit().has(id)}
												loadFlag={inView()}
											/>
										</g>
									)
								}}
							</For>
						</svg>
						<For each={layout().nodes.map((node) => node.id)}>
							{(id) => (
								<Anchor
									node={layout().nodes.find((node) => node.id === id)!}
									caption={captions().get(id) ?? ''}
									tabStop={id === tabStop()}
									pinned={id === pinned()}
									canHover={canHover()}
									uid={uid}
									onHover={setHovered}
									onFocus={setFocused}
									onToggle={(next) =>
										setPinned((value) => (value === next ? null : next))
									}
									onKey={onKey}
								/>
							)}
						</For>
						<Show when={tapped()}>
							<p
								ref={captionRef}
								data-wheel-caption
								{...stylex.props(
									s.tapped,
									tapped()!.y > CENTER ? s.above : s.below,
									s.anchor(
										pct(tapped()!.x),
										pct(
											tapped()!.y +
												(tapped()!.y > CENTER ? -tapped()!.r : tapped()!.r),
										),
									),
								)}
							>
								{captions().get(tapped()!.id)}
							</p>
						</Show>
					</div>
					<div {...stylex.props(s.sr)}>
						<For each={visible().slice().reverse()}>
							{(round) => (
								<ul aria-label={round.name}>
									<For each={round.matches}>
										{(match) => <li>{wheelMatchLabel(match)}</li>}
									</For>
								</ul>
							)}
						</For>
					</div>
				</ScrollAreaContent>
			</ScrollAreaViewport>
			<ScrollAreaScrollbar orientation="horizontal" />
		</ScrollArea>
	)
}
