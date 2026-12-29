import type { Meta } from 'storybook-solidjs-vite'

import * as stylex from '@stylexjs/stylex'

import type { CardDocsArgs } from '../../verification/fluid/docs-data/card'

import { Button } from '../../src/components/button'
import {
	Card,
	CardButton,
	CardContent,
	CardDescription,
	CardFeature,
	CardFooter,
	CardGroup,
	CardHeader,
	CardMedia,
	CardTitle,
} from '../../src/components/card'
import { IconCheck, IconShield } from '../../src/components/icons'
import {
	SegmentedControl,
	SegmentedControlItem,
} from '../../src/components/segmented-control'
import {
	colors,
	font,
	spacing,
	typography,
} from '../../src/styles/tokens.stylex'
import { card } from '../../src/stylex/card'
import {
	CardBasicExample,
	CardComposeExample,
	CardGridExample,
	CardOutlinedExample,
	CardPlayground,
	cardPlaygroundArgs,
	cardPlaygroundArgTypes,
	CardSelectedExample,
	CardSeparatedExample,
} from './card-docs'
import { fluidStory } from './fluid-story'
import { reviewStory } from './review-stage'

// One story per section of FF's Card docs page (reference cases
// `docs-card[-<section>]`); the Playground's configuration is the Controls
// panel. The `Fixture*` stories are not FF examples: they are scenarios of the
// `fluid-card` case of the fluid fixture (stories/previews/fluid-fixture*.tsx)
// that the semantic specs (verification/fluid/semantics-content.ts) drive.
const meta = { title: 'Fluid/Card' } satisfies Meta

export default meta

export const Playground = reviewStory<CardDocsArgs>(
	(args) => <CardPlayground {...args} />,
	{
		case: 'docs-card',
		args: cardPlaygroundArgs,
		argTypes: cardPlaygroundArgTypes,
	},
)
export const Basic = reviewStory(() => <CardBasicExample />, {
	case: 'docs-card-basic',
})
export const GridFluidHover = reviewStory(() => <CardGridExample />, {
	case: 'docs-card-grid',
})
GridFluidHover.storyName = 'Grid: 2-D fluid hover'
export const OutlinedGroup = reviewStory(() => <CardOutlinedExample />, {
	case: 'docs-card-outlined-group',
})
export const SeparatedTiles = reviewStory(() => <CardSeparatedExample />, {
	case: 'docs-card-separated-tiles',
})
export const FullyYours = reviewStory(() => <CardComposeExample />, {
	case: 'docs-card-fully-yours',
})
FullyYours.storyName = 'Fully yours — compose anything'
export const Selected = reviewStory(() => <CardSelectedExample />, {
	case: 'docs-card-selected',
})
export const FixtureList = fluidStory('fluid-card', 'list')
export const FixtureMedia = fluidStory('fluid-card', 'media')
export const FixtureStandalone = fluidStory('fluid-card', 'standalone')

const raisedLayout = stylex.create({
	stack: {
		display: 'flex',
		flexDirection: 'column',
		gap: spacing.space4,
		width: 420,
		maxWidth: '100%',
	},
	grid: {
		display: 'grid',
		gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
		gap: spacing.space3,
	},
	statLabel: {
		fontSize: typography.fontSize3,
		lineHeight: typography.lineHeight3,
		color: colors.mutedForeground,
	},
	statValue: {
		fontSize: typography.fontSize8,
		lineHeight: typography.lineHeight8,
		fontVariationSettings: font.semibold,
		color: colors.foreground,
	},
	heading: {
		margin: 0,
		fontSize: typography.fontSize6,
		lineHeight: typography.lineHeight6,
		fontVariationSettings: font.semibold,
	},
	copy: {
		margin: 0,
		fontSize: typography.fontSize4,
		lineHeight: typography.lineHeight4,
		color: colors.mutedForeground,
	},
})

/**
 * `surface="raised"`: a standalone elevated tile with `colors.card` fill,
 * `shadows.shadow2`, `shape.panel` radius, `size.cardPad` padding, and
 * `size.cardGap` vertical rhythm — for free-form content (stats, forms,
 * controls) as well as structured `CardHeader` / `CardContent` / `CardFooter`.
 */
export const Raised = reviewStory(
	() => {
		const tile = card({ surface: 'raised' })
		return (
			<div data-testid="raised-cards" {...stylex.props(raisedLayout.stack)}>
				<div {...stylex.props(raisedLayout.grid)}>
					<section data-key="freeform-stat" {...tile.root()}>
						<span {...stylex.props(raisedLayout.statLabel)}>Stops routed</span>
						<span {...stylex.props(raisedLayout.statValue)}>1,420</span>
					</section>
					<Card surface="raised" size="compact" data-key="compact-tile">
						<span {...stylex.props(raisedLayout.statLabel)}>Avg savings</span>
						<span {...stylex.props(raisedLayout.statValue)}>18.4%</span>
					</Card>
				</div>
				<Card surface="raised" data-key="freeform-form">
					<h3 {...stylex.props(raisedLayout.heading)}>Route settings</h3>
					<p {...stylex.props(raisedLayout.copy)}>
						Free-form content sits inside a raised surface with no Card parts.
					</p>
					<div>
						<SegmentedControl aria-label="Objective" defaultValue="balanced">
							<SegmentedControlItem value="fast" label="Fastest" />
							<SegmentedControlItem value="balanced" label="Balanced" />
							<SegmentedControlItem value="short" label="Shortest" />
						</SegmentedControl>
					</div>
					<div>
						<Button label="Optimize routes" />
					</div>
				</Card>
				<Card
					surface="raised"
					label="Open billing summary"
					onClick={() => {}}
					data-key="interactive-raised"
				>
					<h3 {...stylex.props(raisedLayout.heading)}>Interactive tile</h3>
					<p {...stylex.props(raisedLayout.copy)}>
						Keeps its shadow2 elevation at rest and adds the hover wash on
						pointer hover.
					</p>
				</Card>
				<Card surface="raised" data-key="structured-raised">
					<CardHeader data-key="structured-header">
						<CardTitle>Structured parts</CardTitle>
						<CardDescription>
							CardHeader, CardContent and CardFooter drop their outer padding
							inside a raised tile.
						</CardDescription>
					</CardHeader>
					<CardContent data-key="structured-content">
						<CardFeature
							icon={IconCheck}
							title="Uniform padding"
							description="No double inset when parts sit inside surface='raised'."
						/>
						<CardFeature
							icon={IconShield}
							title="Mode & region aware"
							description="Follows colors.card and shadows.shadow2 in light and dark."
						/>
					</CardContent>
					<CardFooter data-key="structured-footer">
						<CardButton variant="primary">Continue</CardButton>
						<CardButton variant="ghost">Dismiss</CardButton>
					</CardFooter>
				</Card>
			</div>
		)
	},
	{ case: 'fluid-card', mode: 'raised' },
)

export const InlineMedia = reviewStory(
	() => (
		<div {...stylex.props(raisedLayout.stack)}>
			<Card orientation="inline" data-key="info">
				<CardMedia data-testid="media" icon={IconShield} accent />
				<CardHeader>
					<CardTitle>Account protected</CardTitle>
					<CardDescription>Two-step verification is on.</CardDescription>
				</CardHeader>
			</Card>
			<Card
				orientation="inline"
				data-key="open"
				label="Security settings"
				onClick={() => {}}
			>
				<CardMedia data-testid="media" icon={IconShield} accent />
				<CardHeader>
					<CardTitle>Security settings</CardTitle>
				</CardHeader>
			</Card>
			<Card orientation="inline" data-key="text">
				<CardHeader>
					<CardTitle>Recent activity</CardTitle>
				</CardHeader>
			</Card>
		</div>
	),
	{ case: 'fluid-card', mode: 'inline-media' },
)

export const FramedMedia = reviewStory(
	() => (
		<div {...stylex.props(raisedLayout.stack)}>
			<CardGroup orientation="inline" separated border="outlined">
				<Card
					data-key="group-hover"
					label="Connected devices"
					onClick={() => {}}
				>
					<CardMedia data-testid="media" icon={IconShield} accent />
					<CardHeader>
						<CardTitle>Connected devices</CardTitle>
					</CardHeader>
				</Card>
				<Card
					data-key="disabled"
					disabled
					label="Recovery codes"
					onClick={() => {}}
				>
					<CardMedia data-testid="media" icon={IconCheck} accent />
					<CardHeader>
						<CardTitle>Recovery codes</CardTitle>
					</CardHeader>
				</Card>
				<Card data-key="neutral">
					<CardMedia data-testid="media" icon={IconCheck} />
					<CardHeader>
						<CardTitle>Last sign-in verified</CardTitle>
					</CardHeader>
				</Card>
			</CardGroup>
			<CardGroup
				orientation="inline"
				separated
				border="outlined"
				fluidHover={false}
			>
				<Card data-key="no-hover" label="Trusted contacts" onClick={() => {}}>
					<CardMedia data-testid="media" icon={IconShield} accent />
					<CardHeader>
						<CardTitle>Trusted contacts</CardTitle>
					</CardHeader>
				</Card>
			</CardGroup>
		</div>
	),
	{ case: 'fluid-card', mode: 'framed-media' },
)
