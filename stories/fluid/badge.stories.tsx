import type { Meta } from 'storybook-solidjs-vite'

import * as stylex from '@stylexjs/stylex'
import { For } from 'solid-js'

import { Badge } from '../../src/components/badge'
import * as violet from '../../src/styles/brands/violet.stylex'
import { colors } from '../../src/styles/tokens.stylex'
import {
	BadgeColorsExample,
	BadgeDotExample,
	BadgeSolidExample,
} from './badge-docs'
import { fluidStory } from './fluid-story'
import { reviewStory } from './review-stage'

// One story per section of FF's Badge docs page (reference cases
// `docs-badge-<section>`; the page has no playground). `Fixture` is a scenario
// of the `fluid-badge` case of the fluid fixture (stories/previews/fluid-fixture*.tsx).
const meta = { title: 'Fluid/Badge' } satisfies Meta

const layout = stylex.create({
	column: { display: 'flex', flexDirection: 'column', gap: 12 },
	row: { display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 8 },
	muted: { color: colors.mutedForeground },
})

export default meta

export const Solid = reviewStory(() => <BadgeSolidExample />, {
	case: 'docs-badge-solid',
})
export const Dot = reviewStory(() => <BadgeDotExample />, {
	case: 'docs-badge-dot',
})
export const Colors = reviewStory(() => <BadgeColorsExample />, {
	case: 'docs-badge-colors',
})
export const Fixture = fluidStory('fluid-badge', 'default')

/**
 * Glaze addition: `color` is the one per-component accent (Toggle, Avatar and
 * the rest take it too): a status, `'gray'` or an imported brand bundle. The
 * tint is 15% of the color's solid fill in the page background; text stays
 * foreground ink.
 */
export const Toned = reviewStory(
	() => (
		<div data-testid="toned-badges" {...stylex.attrs(layout.column)}>
			<For each={['solid', 'dot'] as const}>
				{(variant) => (
					<div data-row={variant} {...stylex.attrs(layout.row)}>
						<Badge variant={variant} color="danger" data-key="danger">
							Danger
						</Badge>
						<Badge variant={variant} color="success" data-key="success">
							Success
						</Badge>
						<Badge variant={variant} color={violet.system} data-key="violet">
							Violet
						</Badge>
						<Badge
							variant={variant}
							color="info"
							highContrast
							data-key="high-contrast"
						>
							High contrast
						</Badge>
						<Badge variant={variant} data-key="neutral">
							Neutral
						</Badge>
					</div>
				)}
			</For>
		</div>
	),
	{ case: 'fluid-badge', mode: 'toned' },
)

/**
 * `color="accent"`: the app's accent (FF's `accent`, `brand.accent`), for marks
 * like New that follow the brand color, in each variant.
 */
export const Accent = reviewStory(
	() => (
		<div data-testid="accent-badges" {...stylex.attrs(layout.row)}>
			<For each={['solid', 'dot', 'ghost'] as const}>
				{(variant) => (
					<Badge variant={variant} color="accent" data-key={variant}>
						New
					</Badge>
				)}
			</For>
		</div>
	),
	{ case: 'fluid-badge', mode: 'accent' },
)

/**
 * `ghost`: the dot and its label alone, no outline and no side padding, for
 * rows and tables where the label lines up with the column. The label takes
 * the surrounding text color: here a muted row.
 */
export const Ghost = reviewStory(
	() => (
		<div data-testid="ghost-badges" {...stylex.attrs(layout.row, layout.muted)}>
			<Badge variant="ghost" color="success" data-key="success">
				Active
			</Badge>
			<Badge variant="ghost" color="danger" data-key="danger">
				Failed
			</Badge>
			<Badge variant="ghost" data-key="neutral">
				Draft
			</Badge>
		</div>
	),
	{ case: 'fluid-badge', mode: 'ghost' },
)

/** A badge squeezed into a narrow box ends its label in an ellipsis. */
export const Truncated = reviewStory(
	() => (
		<div data-testid="truncated-badges" {...stylex.attrs(layout.column)}>
			<For each={['solid', 'dot', 'ghost'] as const}>
				{(variant) => (
					<div data-row={variant} style={{ width: '96px' }}>
						<Badge variant={variant} color="info">
							A very long status label
						</Badge>
					</div>
				)}
			</For>
		</div>
	),
	{ case: 'fluid-badge', mode: 'truncated' },
)

/**
 * `wrap`: relaxes nowrap and the fixed height so long labels wrap onto multiple
 * lines inside narrow containers (a sentence at phone width, or a status in a
 * 92px table column) while single-line badges keep the same height.
 */
export const Wrapped = reviewStory(
	() => (
		<div data-testid="wrapped-badges" {...stylex.attrs(layout.column)}>
			<div data-case="sentence" style={{ width: '280px' }}>
				<Badge wrap color="success" data-key="sentence">
					All 20 city benchmarks passed within 1.2% of the optimal baseline
				</Badge>
			</div>
			<div {...stylex.attrs(layout.row)}>
				<For each={['solid', 'dot', 'ghost'] as const}>
					{(variant) => (
						<div data-case={variant} style={{ width: '92px' }}>
							<Badge wrap variant={variant} color="info" data-key={variant}>
								Pending manual review
							</Badge>
						</div>
					)}
				</For>
			</div>
			<div data-case="single-line" {...stylex.attrs(layout.row)}>
				<Badge color="success" data-key="single-plain">
					Active
				</Badge>
				<Badge wrap color="success" data-key="single-wrap">
					Active
				</Badge>
				<Badge variant="dot" color="info" data-key="dot-plain">
					Synced
				</Badge>
				<Badge wrap variant="dot" color="info" data-key="dot-wrap">
					Synced
				</Badge>
			</div>
		</div>
	),
	{ case: 'fluid-badge', mode: 'wrapped' },
)
