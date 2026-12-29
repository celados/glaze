import {
	IconChevronLeft,
	IconChevronRight,
	IconShield,
} from '@celados/glaze/icons'
import { motion } from '@celados/glaze/motion'
import {
	ScrollArea,
	ScrollAreaContent,
	ScrollAreaScrollbar,
	ScrollAreaViewport,
} from '@celados/glaze/scroll-area'
import * as stylex from '@stylexjs/stylex'
import { createMemo, createSignal, For, Show, untrack } from 'solid-js'

import { attachKnockoutBracket } from './motion'
import { bracketStyles as s } from './styles'
import {
	bracketLayout,
	clamp,
	colX,
	isInWindow,
	CARD_H,
	CARD_W,
	GAP_X,
	PAD_X,
	VISIBLE_COLS,
	type Team,
	type MatchSide,
	type Match,
	type KnockoutBracketProps,
} from './utils'
export type {
	Team,
	MatchSide,
	Match,
	Round,
	KnockoutBracketProps,
} from './utils'
const crestSrc = (team: Team) =>
	team.logo ?? (team.code ? `https://flagcdn.com/w80/${team.code}.png` : null)
const initials = (name: string) =>
	name
		.split(/\s+/)
		.slice(0, 2)
		.map((word) => [...word][0])
		.join('')
		.toUpperCase()
function TeamCrest(props: { team: Team | null }) {
	const [failed, setFailed] = createSignal<string | null>(null)
	const src = () => {
		const resolved = props.team ? crestSrc(props.team) : null
		return resolved === failed() ? null : resolved
	}
	return (
		<span {...stylex.props(s.crest)}>
			<Show
				when={src()}
				fallback={
					<Show
						when={props.team}
						fallback={<IconShield {...stylex.props(s.icon, s.shield)} />}
					>
						<span {...stylex.props(s.initials)}>
							{initials(props.team!.name)}
						</span>
					</Show>
				}
			>
				<img
					src={src()!}
					alt=""
					loading="lazy"
					draggable="false"
					onError={() => setFailed(src())}
					{...stylex.props(s.image, Boolean(props.team?.logo) && s.logo)}
				/>
			</Show>
		</span>
	)
}
function TeamRow(props: {
	side: MatchSide
	isWinner: boolean
	decided: boolean
}) {
	return (
		<div {...stylex.props(s.team)}>
			<TeamCrest team={props.side.team} />
			<span
				{...stylex.props(s.name, props.decided && !props.isWinner && s.dim)}
			>
				{props.side.team?.name ?? 'TBD'}
			</span>
			<Show when={props.side.score != null}>
				<span
					{...stylex.props(s.score, props.decided && !props.isWinner && s.dim)}
				>
					{props.side.penalties != null
						? `${props.side.score} (${props.side.penalties})`
						: props.side.score}
				</span>
			</Show>
			<span {...stylex.props(s.markerSlot)}>
				<Show when={props.isWinner}>
					<svg viewBox="0 0 6 8" aria-hidden="true" {...stylex.props(s.marker)}>
						<path d="M6 0 0 4 6 8Z" />
					</svg>
				</Show>
			</span>
		</div>
	)
}
const isFinished = (match: Match) =>
	match.status ? match.status === 'finished' : match.winner != null
const sideLabel = (side: MatchSide) => {
	const name = side.team?.name ?? 'TBD'
	return side.score == null
		? name
		: `${name} ${side.score}${side.penalties != null ? ` (${side.penalties} on penalties)` : ''}`
}
function matchLabel(round: string, match: Match) {
	const finished = isFinished(match),
		sides = finished
			? `${sideLabel(match.home)}, ${sideLabel(match.away)}`
			: `${sideLabel(match.home)} versus ${sideLabel(match.away)}`,
		schedule = finished ? [] : [match.date, match.time].filter(Boolean),
		winner = match.winner ? match[match.winner].team?.name : undefined
	return `${round}: ${sides}${schedule.length ? `, ${schedule.join(', ')}` : ''}${winner ? `, ${winner} won` : ''}`
}
function MatchCard(props: { match: Match }) {
	const finished = () => isFinished(props.match),
		decided = () => finished() && props.match.winner != null,
		badge = () =>
			props.match.badge ??
			(finished()
				? props.match.home.penalties != null ||
					props.match.away.penalties != null
					? 'FT (P)'
					: 'FT'
				: null)
	return (
		<div {...stylex.props(s.card)}>
			<div {...stylex.props(s.schedule)}>
				<span {...stylex.props(s.date)}>
					{[props.match.date, props.match.time].filter(Boolean).join(', ')}
				</span>
				<Show when={badge()}>
					<span {...stylex.props(s.badge)}>{badge()}</span>
				</Show>
			</div>
			<div {...stylex.props(s.teams)}>
				<TeamRow
					side={props.match.home}
					decided={decided()}
					isWinner={decided() && props.match.winner === 'home'}
				/>
				<TeamRow
					side={props.match.away}
					decided={decided()}
					isWinner={decided() && props.match.winner === 'away'}
				/>
			</div>
		</div>
	)
}
export function KnockoutBracket(props: KnockoutBracketProps) {
	const maxPage = () =>
			Math.max(0, props.rounds.length - Math.min(2, props.rounds.length)),
		[current, setCurrent] = createSignal(
			untrack(() => clamp(props.initialRound ?? 1, 0, maxPage())),
		),
		page = () => clamp(current(), 0, maxPage()),
		visibleCols = () => Math.min(VISIBLE_COLS, props.rounds.length)
	const geometry = createMemo(() =>
			bracketLayout(props.rounds, page(), visibleCols()),
		),
		width = () =>
			Math.max(
				0,
				visibleCols() * CARD_W + (visibleCols() - 1) * GAP_X + 2 * PAD_X,
			),
		ref = motion(attachKnockoutBracket)
	const status = () => {
		const names = props.rounds
			.slice(page(), page() + visibleCols())
			.map((round) => round.name)
		return names.length <= 1
			? `Showing ${names[0] ?? 'rounds'}`
			: names.length === 2
				? `Showing ${names[0]} and ${names[1]}`
				: `Showing ${names.slice(0, -1).join(', ')}, and ${names.at(-1)}`
	}
	return (
		<ScrollArea styles={s.root} class={props.class}>
			<ScrollAreaViewport ref={ref} data-knockout-bracket styles={s.viewport}>
				<ScrollAreaContent>
					<section
						aria-label="Tournament bracket"
						{...stylex.props(s.section, s.widthOf(`${width()}px`))}
					>
						<div aria-live="polite" {...stylex.props(s.sr)}>
							{status()}
						</div>
						<div {...stylex.props(s.header)}>
							<div {...stylex.props(s.headerClip)}>
								<For each={props.rounds.map((round) => round.name)}>
									{(name, index) => (
										<div
											data-bracket-motion
											data-x={colX(index(), page())}
											data-opacity={
												isInWindow(index(), page(), visibleCols()) ? 1 : 0
											}
											aria-hidden={
												isInWindow(index(), page(), visibleCols())
													? undefined
													: 'true'
											}
											{...stylex.props(s.title)}
										>
											{name}
										</div>
									)}
								</For>
							</div>
							<Show when={page() > 0}>
								<button
									type="button"
									aria-label="Previous round"
									onClick={() => setCurrent(page() - 1)}
									{...stylex.props(s.nav, s.prev)}
								>
									<span {...stylex.props(s.navCircle)}>
										<IconChevronLeft {...stylex.props(s.icon)} />
									</span>
								</button>
							</Show>
							<Show when={page() < maxPage()}>
								<button
									type="button"
									aria-label="Next round"
									onClick={() => setCurrent(page() + 1)}
									{...stylex.props(s.nav, s.next)}
								>
									<span {...stylex.props(s.navCircle)}>
										<IconChevronRight {...stylex.props(s.icon)} />
									</span>
								</button>
							</Show>
						</div>
						<div
							data-bracket-motion
							data-bracket-stage
							data-height={geometry().containerHeight}
							{...stylex.props(s.stage, s.widthOf(`${width()}px`))}
						>
							<For
								each={geometry().connectors.map((connector) => connector.key)}
							>
								{(key) => {
									const connector = () =>
										geometry().connectors.find((item) => item.key === key)!
									return (
										<div
											data-bracket-motion
											data-bracket-connector
											data-x={connector().x}
											data-y={connector().y}
											data-height={connector().height}
											data-opacity={connector().visible ? 1 : 0}
											data-snap-geometry={
												connector().visible ? 'false' : 'true'
											}
											aria-hidden="true"
											{...stylex.props(s.connector)}
										>
											<span {...stylex.props(s.stem)} />
										</div>
									)
								}}
							</For>
							<For each={props.rounds.map((round) => round.name)}>
								{(name, r) => {
									const round = () => props.rounds[r()],
										visible = () => isInWindow(r(), page(), visibleCols())
									return (
										<ul
											aria-label={name}
											aria-hidden={visible() ? undefined : 'true'}
											{...stylex.props(s.list)}
										>
											<For each={round().matches.map((match) => match.id)}>
												{(id, k) => {
													const match = () =>
														round().matches.find((item) => item.id === id)!
													return (
														<li
															data-bracket-motion
															data-match-id={id}
															data-x={colX(r(), page())}
															data-y={geometry().cy[r()][k()] - CARD_H / 2}
															data-opacity={visible() ? 1 : 0}
															aria-label={matchLabel(name, match())}
															{...stylex.props(s.match)}
														>
															<MatchCard match={match()} />
														</li>
													)
												}}
											</For>
										</ul>
									)
								}}
							</For>
						</div>
						<Show when={props.thirdPlace}>
							<div {...stylex.props(s.third)}>
								<ul
									aria-label={props.thirdPlaceLabel ?? 'Third place play-off'}
									{...stylex.props(s.list)}
								>
									<li
										aria-label={matchLabel(
											props.thirdPlaceLabel ?? 'Third place play-off',
											props.thirdPlace!,
										)}
									>
										<p {...stylex.props(s.thirdLabel)}>
											{props.thirdPlaceLabel ?? 'Third place play-off'}
										</p>
										<MatchCard match={props.thirdPlace!} />
									</li>
								</ul>
							</div>
						</Show>
					</section>
				</ScrollAreaContent>
			</ScrollAreaViewport>
			<ScrollAreaScrollbar orientation="horizontal" />
		</ScrollArea>
	)
}
