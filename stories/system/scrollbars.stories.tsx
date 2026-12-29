import type { Meta, StoryObj } from 'storybook-solidjs-vite'

import * as stylex from '@stylexjs/stylex'
import { For } from 'solid-js'

import {
	ScrollArea,
	ScrollAreaContent,
	ScrollAreaScrollbar,
	ScrollAreaViewport,
} from '../../src/components/scroll-area'
import { colors, shape, spacing } from '../../src/styles/tokens.stylex'
import { text } from '../../src/stylex/text'
import { Page, Pair } from './pair'

// System / Scrollbars: skills/glaze/references/system.md#scrolling as a ❌/✅
// pair.

const meta = { title: 'System/Scrollbars' } satisfies Meta

export default meta

const s = stylex.create({
	box: {
		height: 200,
		borderWidth: 1,
		borderStyle: 'solid',
		borderColor: colors.border,
		borderRadius: shape.container,
	},
	// ❌ the platform's scrollbar, always on, in its own colors.
	// oxlint-disable-next-line glaze-repo/native-scroll -- the platform's bar, shown on purpose as the problem ScrollArea solves (data-native-scrollbar-demo exempts it from tests/native-scrollbars.ts)
	native: { overflowY: 'auto', boxSizing: 'border-box' },
	rows: { display: 'grid', padding: spacing.space3 },
	row: { paddingInline: spacing.space3, paddingBlock: spacing.space2 },
})

const releases = Array.from(
	{ length: 20 },
	(_, i) => `v0.${20 - i}.0 — release notes`,
)

function Rows() {
	return (
		<div {...stylex.props(s.rows)}>
			<For each={releases}>
				{(release) => (
					<div {...stylex.props(s.row)}>
						<span {...text()}>{release}</span>
					</div>
				)}
			</For>
		</div>
	)
}

export const Rules: StoryObj = {
	render: () => (
		<Page>
			<Pair
				rule="bare overflow: auto"
				fix="ScrollArea"
				bad={() => (
					<div data-native-scrollbar-demo {...stylex.props(s.box, s.native)}>
						<Rows />
					</div>
				)}
				good={() => (
					<ScrollArea styles={s.box}>
						<ScrollAreaViewport role="region" aria-label="Releases">
							<ScrollAreaContent>
								<Rows />
							</ScrollAreaContent>
						</ScrollAreaViewport>
						<ScrollAreaScrollbar />
					</ScrollArea>
				)}
			/>
		</Page>
	),
}
