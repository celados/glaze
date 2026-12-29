import type { Meta, StoryObj } from 'storybook-solidjs-vite'

import * as stylex from '@stylexjs/stylex'
import { For } from 'solid-js'

import type { TextRole } from '../../src/stylex/text'

import { sizes } from '../../src/styles/sizes.stylex'
import { colors, spacing } from '../../src/styles/tokens.stylex'
import { text } from '../../src/stylex/text'
import { Page, Pair } from './pair'

// System / Type: the six `text()` roles and the rules of
// skills/glaze/references/system.md#type, as ❌/✅ pairs. The rule text lives in
// the skill; these stories only show it.

const meta = { title: 'System/Type' } satisfies Meta

export default meta

const s = stylex.create({
	ladders: {
		display: 'grid',
		gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))',
		gap: spacing.space6,
	},
	ladder: { display: 'grid', gap: spacing.space3, alignContent: 'start' },
	row: {
		display: 'grid',
		gridTemplateColumns: '72px 1fr',
		alignItems: 'baseline',
		gap: spacing.space3,
	},
	// The ❌ side: what the rule replaces, written the way apps write it.
	badEyebrow: {
		fontSize: 11,
		fontWeight: 600,
		letterSpacing: '0.08em',
		textTransform: 'uppercase',
		color: colors.mutedForeground,
	},
	badTitle: { margin: 0, fontSize: 18, fontWeight: 700 },
	badMeta: { margin: 0, fontSize: 13, opacity: 0.5 },
	badBody: { margin: 0, fontSize: 15, lineHeight: 1.6 },
})

const roles: { role: TextRole; sample: string }[] = [
	{ role: 'display', sample: 'Quarterly review' },
	{ role: 'heading', sample: 'Revenue by region' },
	{ role: 'title', sample: 'Invite teammates' },
	{ role: 'subtitle', sample: 'Share the workspace with your team' },
	{ role: 'body', sample: 'Members can edit every page in this workspace.' },
	{ role: 'caption', sample: 'Updated 3 minutes ago' },
]

function Ladder(props: { label: string; compact?: boolean }) {
	return (
		<div {...stylex.props(s.ladder, props.compact ? sizes.compact : null)}>
			<span {...text({ role: 'caption', tone: 'muted' })}>{props.label}</span>
			<For each={roles}>
				{(r) => (
					<div {...stylex.props(s.row)}>
						<span {...text({ role: 'caption', tone: 'muted' })}>{r.role}</span>
						<span {...text({ role: r.role })}>{r.sample}</span>
					</div>
				)}
			</For>
		</div>
	)
}

export const Roles: StoryObj = {
	render: () => (
		<Page>
			<div {...stylex.props(s.ladders)}>
				<Ladder label="default" />
				<Ladder label="compact (sizes.compact on the region)" compact />
			</div>
		</Page>
	),
}

export const Rules: StoryObj = {
	render: () => (
		<Page>
			<Pair
				rule="eyebrow, uppercase, tracking, raw sizes"
				fix="text()"
				bad={() => (
					<>
						<span {...stylex.props(s.badEyebrow)}>Billing</span>
						<h3 {...stylex.props(s.badTitle)}>Payment method</h3>
						<p {...stylex.props(s.badBody)}>
							Visa ending in 4242, expires 08/28.
						</p>
					</>
				)}
				good={() => (
					<>
						<h3 {...text({ role: 'title' })}>Payment method</h3>
						<p {...text()}>Visa ending in 4242, expires 08/28.</p>
					</>
				)}
			/>
			<Pair
				rule="secondary text as opacity"
				fix="text({ tone: 'muted' })"
				bad={() => (
					<>
						<p {...text()}>Deploy finished</p>
						<p {...stylex.props(s.badMeta)}>main · 2 minutes ago</p>
					</>
				)}
				good={() => (
					<>
						<p {...text()}>Deploy finished</p>
						<p {...text({ role: 'caption', tone: 'muted' })}>
							main · 2 minutes ago
						</p>
					</>
				)}
			/>
		</Page>
	),
}
