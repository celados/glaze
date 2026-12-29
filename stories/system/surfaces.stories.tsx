import type { Meta, StoryObj } from 'storybook-solidjs-vite'

import * as stylex from '@stylexjs/stylex'
import { For } from 'solid-js'

import { colors, shape, spacing } from '../../src/styles/tokens.stylex'
import { surface } from '../../src/stylex/surface'
import { text } from '../../src/stylex/text'
import { Page, Pair } from './pair'

// System / Surfaces: skills/glaze/references/system.md#surfaces-and-corners as
// ❌/✅ pairs. The "dialog" is a level-5 surface (page + 4); the popover inside
// it sits two levels above that.

const meta = { title: 'System/Surfaces' } satisfies Meta

export default meta

const s = stylex.create({
	dialog: {
		display: 'grid',
		gap: spacing.space3,
		padding: spacing.space4,
		borderRadius: shape.container,
	},
	popover: {
		display: 'grid',
		padding: spacing.space1,
		borderRadius: shape.menuContainer,
	},
	item: { paddingInline: spacing.space3, paddingBlock: spacing.space2 },
	// ❌ a fixed color: the same white as the dialog, in light mode.
	badPopover: { backgroundColor: '#FFFFFF' },
	outer: { padding: 8, borderRadius: shape.sheet },
	inner: { height: 96, backgroundColor: colors.muted },
	// ❌ the outer radius repeated inside an 8px inset.
	badInner: { borderRadius: shape.sheet },
	// ✅ 24 − 8 = 16: inner = outer − inset.
	goodInner: { borderRadius: shape.panel },
})

function Dialog(props: { good: boolean }) {
	const popover = () => {
		if (props.good) return surface({ level: 7, scope: true }, s.popover)
		return stylex.attrs(s.popover, s.badPopover)
	}
	return (
		<div {...surface({ level: 5, scope: true }, s.dialog)}>
			<span {...text({ role: 'title' })}>Share document</span>
			<div {...popover()}>
				<For each={['Can view', 'Can comment', 'Can edit']}>
					{(label) => (
						<div {...stylex.attrs(s.item)}>
							<span {...text()}>{label}</span>
						</div>
					)}
				</For>
			</div>
		</div>
	)
}

function Nested(props: { inner: typeof s.badInner | typeof s.goodInner }) {
	return (
		<div {...surface({ level: 3 }, s.outer)}>
			<div {...stylex.attrs(s.inner, props.inner)} />
		</div>
	)
}

export const Rules: StoryObj = {
	render: () => (
		<Page>
			<Pair
				rule="popover with a hard-coded background"
				fix="surface({ level, scope: true })"
				bad={() => <Dialog good={false} />}
				good={() => <Dialog good />}
			/>
			<Pair
				rule="same radius inside and out"
				fix="concentric: shape.sheet → shape.panel at 8px"
				bad={() => <Nested inner={s.badInner} />}
				good={() => <Nested inner={s.goodInner} />}
			/>
		</Page>
	),
}
