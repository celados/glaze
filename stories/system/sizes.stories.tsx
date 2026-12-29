import type { Meta, StoryObj } from 'storybook-solidjs-vite'

import * as stylex from '@stylexjs/stylex'
import { createSignal } from 'solid-js'

import {
	Select,
	SelectContent,
	SelectTrigger,
} from '../../src/components/select'
import { sizes } from '../../src/styles/sizes.stylex'
import { colors, shape, size, spacing } from '../../src/styles/tokens.stylex'
import { button } from '../../src/stylex/button'
import { text } from '../../src/stylex/text'
import { Page, Pair } from './pair'

// System / Sizes: skills/glaze/references/system.md#size-and-density as ❌/✅
// pairs, and one region under `sizes.compact`.

const meta = { title: 'System/Sizes' } satisfies Meta

export default meta

const s = stylex.create({
	toolbar: {
		display: 'flex',
		flexWrap: 'wrap',
		alignItems: 'center',
		gap: size.gap,
	},
	chip: {
		display: 'flex',
		alignItems: 'center',
		boxSizing: 'border-box',
		borderWidth: 1,
		borderStyle: 'solid',
		borderColor: colors.border,
		borderRadius: shape.bg,
	},
	// ❌ a third height next to the 36px controls.
	badChip: { height: 40, paddingInline: 14 },
	goodChip: { height: size.control, paddingInline: size.itemPx },
	regions: {
		display: 'grid',
		gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))',
		gap: spacing.space6,
	},
	region: { display: 'grid', gap: spacing.space3, alignContent: 'start' },
})

const views = [
	{ value: 'all', label: 'All issues' },
	{ value: 'mine', label: 'Assigned to me' },
]

function ViewSelect() {
	const [view, setView] = createSignal('all')
	return (
		<Select
			items={[...views]}
			value={view() || null}
			onValueChange={(value) => setView(value ?? '')}
		>
			<SelectTrigger />
			<SelectContent />
		</Select>
	)
}

function Toolbar(props: { chip: typeof s.badChip | typeof s.goodChip }) {
	return (
		<div {...stylex.props(s.toolbar)}>
			<ViewSelect />
			<div {...stylex.props(s.chip, props.chip)}>
				<span {...text()}>Status: open</span>
			</div>
		</div>
	)
}

function Region(props: { label: string; compact?: boolean }) {
	return (
		<div {...stylex.props(s.region, props.compact ? sizes.compact : null)}>
			<span {...text({ role: 'caption', tone: 'muted' })}>{props.label}</span>
			<span {...text({ role: 'title' })}>Issues</span>
			<Toolbar chip={s.goodChip} />
			<div {...stylex.props(s.toolbar)}>
				<button type="button" {...button()}>
					New issue
				</button>
				<button type="button" {...button({ variant: 'secondary' })}>
					Export
				</button>
			</div>
			<span {...text({ role: 'caption', tone: 'muted' })}>
				12 open · updated 3 minutes ago
			</span>
		</div>
	)
}

export const Rules: StoryObj = {
	render: () => (
		<Page>
			<Pair
				rule="a 40px custom row beside a Select"
				fix="size.control and size.itemPx"
				bad={() => <Toolbar chip={s.badChip} />}
				good={() => <Toolbar chip={s.goodChip} />}
			/>
		</Page>
	),
}

export const Compact: StoryObj = {
	render: () => (
		<Page>
			<div {...stylex.props(s.regions)}>
				<Region label="default" />
				<Region label="compact (sizes.compact on the region)" compact />
			</div>
		</Page>
	),
}
