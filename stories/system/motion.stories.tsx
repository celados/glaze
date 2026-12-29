import type { Meta, StoryObj } from 'storybook-solidjs-vite'

import * as stylex from '@stylexjs/stylex'
import { animate } from 'motion'
import { createSignal, For, untrack } from 'solid-js'

import type { SpringTier } from '../../src/motion/fluid/springs'

import { fluidSpring } from '../../src/motion/fluid/springs'
import { colors, shape, spacing } from '../../src/styles/tokens.stylex'
import { button } from '../../src/stylex/button'
import { surface } from '../../src/stylex/surface'
import { text } from '../../src/stylex/text'
import { Page, Pair } from './pair'

// System / Motion: skills/glaze/references/system.md#motion as ❌/✅ pairs, and
// the three spring tiers side by side.

const meta = { title: 'System/Motion' } satisfies Meta

export default meta

const s = stylex.create({
	demo: { display: 'grid', gap: spacing.space3, justifyItems: 'start' },
	panel: {
		boxSizing: 'border-box',
		width: '100%',
		padding: spacing.space3,
		borderRadius: shape.container,
	},
	// ❌ a fourth speed, and a layout property.
	badPanel: {
		overflow: 'hidden',
		transitionProperty: 'height, padding',
		transitionDuration: '300ms',
		transitionTimingFunction: 'ease',
	},
	badClosed: { height: 0, paddingBlock: 0 },
	badOpen: { height: 64 },
	goodPanel: { transformOrigin: 'top', opacity: 0, transform: 'scale(0.96)' },
	tiers: { display: 'grid', gap: spacing.space3, width: '100%' },
	track: {
		display: 'grid',
		gridTemplateColumns: '112px 1fr',
		alignItems: 'center',
		gap: spacing.space3,
	},
	rail: {
		height: 28,
		borderRadius: shape.bg,
		backgroundColor: colors.muted,
	},
	dot: {
		width: 28,
		height: 28,
		borderRadius: shape.bg,
		backgroundColor: colors.foreground,
	},
})

const tiers: SpringTier[] = ['fast', 'moderate', 'slow']

function spring(tier: SpringTier) {
	const { type, duration, bounce } = fluidSpring[tier]
	return { type, duration, bounce }
}

function Body() {
	return <span {...text()}>Three new comments on “Q3 plan”.</span>
}

function BadPanel() {
	const [open, setOpen] = createSignal(false)
	return (
		<div {...stylex.props(s.demo)}>
			<button
				type="button"
				{...button({ variant: 'secondary' })}
				onClick={() => setOpen((v) => !v)}
			>
				Toggle
			</button>
			<div
				{...surface(
					{ level: 3 },
					s.panel,
					s.badPanel,
					open() ? s.badOpen : s.badClosed,
				)}
			>
				<Body />
			</div>
		</div>
	)
}

function GoodPanel() {
	let panel!: HTMLDivElement
	let open = false
	const toggle = () => {
		open = !open
		const tier = fluidSpring.moderate
		const transition = open ? spring('moderate') : tier.exit
		animate(
			panel,
			{ opacity: open ? 1 : 0, transform: open ? 'scale(1)' : 'scale(0.96)' },
			transition,
		)
	}
	return (
		<div {...stylex.props(s.demo)}>
			<button
				type="button"
				{...button({ variant: 'secondary' })}
				onClick={toggle}
			>
				Toggle
			</button>
			<div ref={panel} {...surface({ level: 3 }, s.panel, s.goodPanel)}>
				<Body />
			</div>
		</div>
	)
}

function TierTracks() {
	const dots: HTMLDivElement[] = []
	let out = false
	const play = () => {
		out = !out
		tiers.forEach((tier, i) => {
			const transition = out ? spring(tier) : fluidSpring[tier].exit
			animate(
				dots[i]!,
				{ transform: out ? 'translateX(160px)' : 'translateX(0px)' },
				transition,
			)
		})
	}
	return (
		<div {...stylex.props(s.demo)}>
			<button type="button" {...button()} onClick={play}>
				Play
			</button>
			<div {...stylex.props(s.tiers)}>
				<For each={tiers}>
					{(tier, i) => (
						<div {...stylex.props(s.track)}>
							<span {...text({ role: 'caption', tone: 'muted' })}>
								{tier} {fluidSpring[tier].duration}s
							</span>
							<div {...stylex.props(s.rail)}>
								<div
									ref={(el) => (dots[untrack(i)] = el)}
									{...stylex.props(s.dot)}
								/>
							</div>
						</div>
					)}
				</For>
			</div>
		</div>
	)
}

export const Rules: StoryObj = {
	render: () => (
		<Page>
			<Pair
				rule="300ms literal, animating height"
				fix="fluidSpring.moderate in, .exit out, transform + opacity"
				bad={() => <BadPanel />}
				good={() => <GoodPanel />}
			/>
		</Page>
	),
}

export const Tiers: StoryObj = {
	render: () => (
		<Page>
			<span {...text({ role: 'caption', tone: 'muted' })}>
				Enter on the spring, return on the exit tween (one tier quicker, no
				bounce).
			</span>
			<TierTracks />
		</Page>
	),
}
