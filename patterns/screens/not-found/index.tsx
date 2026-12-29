import type { JSX } from '@solidjs/web'

import { motion } from '@celados/glaze/motion'
import * as stylex from '@stylexjs/stylex'
import { For } from 'solid-js'

import { Magnetic } from '../../effects/magnetic'
import { TextReveal } from '../../effects/text-motion'
import { compactPress } from '../../shared/compact-motion'
import {
	attachNotFoundStack,
	attachNotFoundSpotlight,
	attachNotFoundScramble,
} from './motion'
import { notFoundStyles as s } from './styles'
export interface NotFoundProps {
	class?: string
	code?: string
	title?: string
	description?: string
	homeHref?: string
	homeLabel?: string
	browseHref?: string
	browseLabel?: string
}
export const NOT_FOUND_DEFAULTS = {
	code: '404',
	title: 'Page not found',
	description:
		'The page you are looking for moved, vanished, or never existed.',
	homeHref: '/',
	homeLabel: 'Back home',
	browseHref: '/components/motion',
	browseLabel: 'Browse components',
} as const
export function NotFoundActions(
	props: Pick<
		NotFoundProps,
		'homeHref' | 'homeLabel' | 'browseHref' | 'browseLabel' | 'class'
	>,
) {
	const home = compactPress(0.96, 1.02),
		browse = compactPress(0.96, 1.02)
	return (
		<div
			{...stylex.props(s.actions)}
			class={[stylex.props(s.actions).class, props.class]}
		>
			<a
				ref={home}
				href={props.homeHref ?? NOT_FOUND_DEFAULTS.homeHref}
				{...stylex.props(s.action, s.primary)}
			>
				{props.homeLabel ?? NOT_FOUND_DEFAULTS.homeLabel}
			</a>
			<a
				ref={browse}
				href={props.browseHref ?? NOT_FOUND_DEFAULTS.browseHref}
				{...stylex.props(s.action, s.secondary)}
			>
				{props.browseLabel ?? NOT_FOUND_DEFAULTS.browseLabel}
			</a>
		</div>
	)
}
export function NotFoundStage(props: {
	class?: string
	children: JSX.Element
}) {
	return (
		<div
			{...stylex.props(s.stage)}
			class={[stylex.props(s.stage).class, props.class]}
		>
			{props.children}
		</div>
	)
}
function Copy(props: NotFoundProps) {
	return (
		<div {...stylex.props(s.copy)}>
			<p {...stylex.props(s.title)}>
				{props.title ?? NOT_FOUND_DEFAULTS.title}
			</p>
			<p {...stylex.props(s.description)}>
				{props.description ?? NOT_FOUND_DEFAULTS.description}
			</p>
		</div>
	)
}
export function NotFoundStacked(props: NotFoundProps) {
	const ref = motion(attachNotFoundStack)
	return (
		<NotFoundStage class={props.class}>
			<div ref={ref} data-not-found-deck {...stylex.props(s.deck)}>
				<div aria-hidden="true" {...stylex.props(s.card)} />
				<div aria-hidden="true" {...stylex.props(s.card)} />
				<div {...stylex.props(s.card, s.front)}>
					<h1 {...stylex.props(s.code, s.deckCode)}>
						{props.code ?? NOT_FOUND_DEFAULTS.code}
					</h1>
					<span {...stylex.props(s.deckLabel)}>out of the deck</span>
				</div>
			</div>
			<Copy {...props} />
			<NotFoundActions {...props} class={undefined} />
		</NotFoundStage>
	)
}
export function NotFoundMagnetic(props: NotFoundProps) {
	return (
		<NotFoundStage class={props.class}>
			<h1
				aria-label={props.code ?? NOT_FOUND_DEFAULTS.code}
				{...stylex.props(s.code, s.magneticCode)}
			>
				<For each={(props.code ?? NOT_FOUND_DEFAULTS.code).split('')}>
					{(char, index) => (
						<Magnetic
							strength={0.6}
							styles={index() > 0 ? s.negativeMargin : undefined}
						>
							<span aria-hidden="true" {...stylex.props(s.glyph)}>
								{char}
							</span>
						</Magnetic>
					)}
				</For>
			</h1>
			<Copy {...props} />
			<NotFoundActions {...props} class={undefined} />
		</NotFoundStage>
	)
}
export function NotFoundSpotlight(props: NotFoundProps) {
	const ref = motion(attachNotFoundSpotlight)
	return (
		<NotFoundStage class={props.class}>
			<div ref={ref} data-not-found-spotlight {...stylex.props(s.spotlight)}>
				<span
					aria-hidden="true"
					{...stylex.props(s.code, s.spotCode, s.spotDim)}
				>
					{props.code ?? NOT_FOUND_DEFAULTS.code}
				</span>
				<h1
					data-spotlight-code
					aria-label={props.code ?? NOT_FOUND_DEFAULTS.code}
					{...stylex.props(s.code, s.spotCode, s.spotBright)}
				>
					<span aria-hidden="true">
						{props.code ?? NOT_FOUND_DEFAULTS.code}
					</span>
				</h1>
			</div>
			<Copy {...props} />
			<NotFoundActions {...props} class={undefined} />
		</NotFoundStage>
	)
}
function Scramble(props: { text: string }) {
	const ref = motion(attachNotFoundScramble)
	return (
		<span ref={ref} data-scramble={props.text} {...stylex.props(s.tabular)}>
			{props.text}
		</span>
	)
}
export function NotFoundGlitch(props: NotFoundProps) {
	return (
		<NotFoundStage class={props.class}>
			<div data-not-found-glitch {...stylex.props(s.glitch)}>
				<span aria-hidden="true" {...stylex.props(s.ghost, s.red)}>
					<Scramble text={props.code ?? NOT_FOUND_DEFAULTS.code} />
				</span>
				<span aria-hidden="true" {...stylex.props(s.ghost, s.cyan)}>
					<Scramble text={props.code ?? NOT_FOUND_DEFAULTS.code} />
				</span>
				<h1 {...stylex.props(s.relative)}>
					<Scramble text={props.code ?? NOT_FOUND_DEFAULTS.code} />
				</h1>
			</div>
			<Copy {...props} />
			<NotFoundActions {...props} class={undefined} />
		</NotFoundStage>
	)
}
const typeSpring = { stiffness: 320, damping: 30, mass: 0.6 }
export function NotFoundTerminal(props: NotFoundProps) {
	return (
		<NotFoundStage class={props.class}>
			<div {...stylex.props(s.terminal)}>
				<div {...stylex.props(s.terminalHeader)}>
					<span {...stylex.props(s.dot, s.redDot)} />
					<span {...stylex.props(s.dot, s.yellowDot)} />
					<span {...stylex.props(s.dot, s.greenDot)} />
					<span {...stylex.props(s.path)}>~/beui</span>
				</div>
				<div {...stylex.props(s.terminalBody)}>
					<TextReveal
						as="p"
						split="char"
						stagger={0.018}
						blur={6}
						yOffset={0}
						spring={typeSpring}
						class={stylex.props(s.whiteText).class}
						text="$ cd /page"
					/>
					<TextReveal
						as="p"
						split="char"
						stagger={0.012}
						delay={0.45}
						blur={6}
						yOffset={0}
						spring={typeSpring}
						class={stylex.props(s.errorText, s.terminalLine).class}
						text="cd: no such file or directory: /page"
					/>
					<p {...stylex.props(s.prompt)}>
						<TextReveal
							as="span"
							split="char"
							stagger={0.018}
							delay={1.1}
							blur={6}
							yOffset={0}
							spring={typeSpring}
							text={`$ status ${props.code ?? NOT_FOUND_DEFAULTS.code}`}
						/>
						<span {...stylex.props(s.cursor)} />
					</p>
				</div>
			</div>
			<Copy {...props} />
			<NotFoundActions {...props} class={undefined} />
		</NotFoundStage>
	)
}
