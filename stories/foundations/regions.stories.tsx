import type { Meta, StoryObj } from 'storybook-solidjs-vite'

import * as stylex from '@stylexjs/stylex'
import { For } from 'solid-js'

import { Badge } from '../../src/components/badge'
import { Card, CardContent } from '../../src/components/card'
import { Checkbox } from '../../src/components/checkbox'
import {
	Field,
	FieldControl,
	FieldError,
	FieldLabel,
} from '../../src/components/field'
import {
	Progress,
	ProgressIndicator,
	ProgressTrack,
} from '../../src/components/progress'
import {
	Select,
	SelectContent,
	SelectTrigger,
} from '../../src/components/select'
import { Switch } from '../../src/components/switch'
import * as blue from '../../src/styles/brands/blue.stylex'
import * as grass from '../../src/styles/brands/grass.stylex'
import * as orange from '../../src/styles/brands/orange.stylex'
import * as violet from '../../src/styles/brands/violet.stylex'
import * as yellow from '../../src/styles/brands/yellow.stylex'
import * as slate from '../../src/styles/grays/slate.stylex'
import { region, type RegionBrand } from '../../src/styles/regions'
import { brands, type BrandId } from '../../src/styles/theme-catalog'
import { colors, font } from '../../src/styles/tokens.stylex'
import { button } from '../../src/stylex/button'

// Colored regions (docs/theming.md "Regions and grounds", docs/color-regions.md):
// `region()` puts a section on the page, on its brand's tint or on its brand's
// solid color, with ink pairs proven readable per brand and mode. Each story
// is one thing the model promises; Probes/Region Oracle measures them all.

const meta = { title: 'Foundations/Regions' } satisfies Meta

export default meta

const s = stylex.create({
	stage: {
		display: 'grid',
		gap: 16,
		padding: 24,
		fontFamily: font.sans,
		color: colors.foreground,
	},
	columns: {
		display: 'grid',
		gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
		alignItems: 'start',
		gap: 16,
	},
	block: {
		display: 'grid',
		alignContent: 'start',
		gap: 14,
		padding: 24,
		borderRadius: 16,
	},
	eyebrow: {
		margin: 0,
		fontSize: 12,
		fontWeight: 500,
		letterSpacing: '0.04em',
		textTransform: 'uppercase',
	},
	title: { margin: 0, fontSize: 22, fontWeight: 600, lineHeight: 1.2 },
	muted: { margin: 0, fontSize: 14, color: colors.mutedForeground },
	row: { display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 12 },
	tiles: {
		display: 'grid',
		gridTemplateColumns: 'repeat(auto-fill, minmax(180px, 1fr))',
		gap: 8,
	},
	tile: {
		display: 'grid',
		gap: 8,
		padding: 14,
		borderRadius: 12,
		fontSize: 13,
	},
	tileName: { margin: 0, fontWeight: 600 },
	progress: { width: 160 },
	// Room for the open list under its trigger.
	listRoom: { minHeight: 200 },
})

type Ground = 'page' | 'tint' | 'solid'

const brandChoices = { violet, blue, orange, yellow, grass } as const
type BrandChoice = keyof typeof brandChoices

/** One region's sample: text, a primary and a secondary action, marks (on and off). */
function Sample(props: { ground: Ground; brand: RegionBrand }) {
	return (
		<section
			{...stylex.attrs(
				...region({ ground: props.ground, brand: props.brand }),
				s.block,
			)}
		>
			<p {...stylex.attrs(s.eyebrow)}>{props.ground} ground</p>
			<h3 {...stylex.attrs(s.title)}>Ship the release</h3>
			<p {...stylex.attrs(s.muted)}>
				Muted text reads on the ground too, proven per brand and mode.
			</p>
			<div {...stylex.attrs(s.row)}>
				<button type="button" {...button()}>
					Publish
				</button>
				<button type="button" {...button({ variant: 'secondary' })}>
					Preview
				</button>
				<button type="button" {...button({ variant: 'ghost' })}>
					Later
				</button>
			</div>
			<div {...stylex.attrs(s.row)}>
				<Switch label="Notify" defaultChecked />
				<Switch label="Mute" />
				<Checkbox label="Public" defaultChecked />
				<Badge>Beta</Badge>
			</div>
			<Progress value={64} aria-label="Upload" styles={s.progress}>
				<ProgressTrack>
					<ProgressIndicator />
				</ProgressTrack>
			</Progress>
		</section>
	)
}

/** The page, the tint and the solid ground of one brand, side by side. */
export const Grounds: StoryObj<{ brand: BrandChoice }> = {
	args: { brand: 'violet' },
	argTypes: {
		brand: { control: 'select', options: Object.keys(brandChoices) },
	},
	render: (args) => (
		<div {...stylex.attrs(s.stage)}>
			<div {...stylex.attrs(s.columns)}>
				<For each={['page', 'tint', 'solid'] as const}>
					{(ground) => (
						<Sample ground={ground} brand={brandChoices[args.brand]} />
					)}
				</For>
			</div>
		</div>
	),
}

/**
 * Every stock brand on its tint and its solid color: the ink, the solid pick
 * (step 9, 10 or 11) and the controls follow what reads on each.
 */
export const Brands = () => {
	const ids = (Object.keys(brands) as BrandId[]).filter(
		(id): id is Exclude<BrandId, 'default'> => id !== 'default',
	)
	return (
		<div {...stylex.attrs(s.stage)}>
			<For each={['tint', 'solid'] as const}>
				{(ground) => (
					<div {...stylex.attrs(s.tiles)}>
						<For each={ids}>
							{(id) => (
								<div
									{...stylex.attrs(
										...region({ ground, brand: brands[id] }),
										s.tile,
									)}
								>
									<p {...stylex.attrs(s.tileName)}>{id}</p>
									<p {...stylex.attrs(s.muted)}>{ground}</p>
									<div {...stylex.attrs(s.row)}>
										<button type="button" {...button({ size: 'compact' })}>
											Go
										</button>
										<Switch aria-label={`${id} ${ground}`} defaultChecked />
										<Checkbox
											aria-label={`${id} ${ground} box`}
											defaultChecked
										/>
									</div>
								</div>
							)}
						</For>
					</div>
				)}
			</For>
		</div>
	)
}

/**
 * Status content on a solid ground sits on a Card, which returns to the page;
 * a list opened from the ground reads as on the page too.
 */
export const ReturnToPage = () => (
	<div {...stylex.attrs(s.stage)}>
		<section
			{...stylex.attrs(...region({ ground: 'solid', brand: violet }), s.block)}
		>
			<h3 {...stylex.attrs(s.title)}>Claim your handle</h3>
			<p {...stylex.attrs(s.muted)}>
				The card and the list below are page surfaces on a solid region.
			</p>
			<div {...stylex.attrs(s.columns)}>
				<Card>
					<CardContent>
						<Field name="handle" invalid>
							<FieldLabel>Handle</FieldLabel>
							<FieldControl defaultValue="ada" />
							<FieldError match>That handle is taken.</FieldError>
						</Field>
					</CardContent>
				</Card>
				<div {...stylex.attrs(s.listRoom)}>
					<Select
						items={[
							{ value: 'monthly', label: 'Monthly' },
							{ value: 'yearly', label: 'Yearly' },
						]}
						defaultValue="yearly"
						open
					>
						<SelectTrigger aria-label="Billing" />
						<SelectContent />
					</Select>
				</div>
			</div>
		</section>
	</div>
)

/**
 * Regions nest: a page region inside a solid one returns to the page, and a
 * region that pins a mode names its gray as well as its brand.
 */
export const Nested = () => (
	<div {...stylex.attrs(s.stage)}>
		<section
			{...stylex.attrs(...region({ ground: 'solid', brand: blue }), s.block)}
		>
			<h3 {...stylex.attrs(s.title)}>Solid, blue</h3>
			<section {...stylex.attrs(...region({ ground: 'page' }), s.block)}>
				<p {...stylex.attrs(s.eyebrow)}>page inside solid</p>
				<div {...stylex.attrs(s.row)}>
					<button type="button" {...button()}>
						Page action
					</button>
					<Switch label="Back on the page" defaultChecked />
				</div>
			</section>
		</section>
		<section
			{...stylex.attrs(
				...region({ ground: 'tint', brand: grass, gray: slate, mode: 'dark' }),
				s.block,
			)}
		>
			<p {...stylex.attrs(s.eyebrow)}>tint, dark mode pinned</p>
			<h3 {...stylex.attrs(s.title)}>Grass on slate, always dark</h3>
			<div {...stylex.attrs(s.row)}>
				<button type="button" {...button()}>
					Continue
				</button>
				<Checkbox label="Remember" defaultChecked />
			</div>
		</section>
	</div>
)

/**
 * A tint and a solid region, each with a Select open inside: the case the
 * server render and the hydration checks take (tests/ssr/layers/regions.test.tsx,
 * tests/ssr/hydration/components/regions.tsx). The lists read as on the page.
 */
export const SelectInside = () => (
	<div {...stylex.attrs(s.stage)}>
		<div {...stylex.attrs(s.columns)}>
			<For each={['tint', 'solid'] as const}>
				{(ground) => (
					<section
						data-testid={`region-${ground}`}
						{...stylex.attrs(...region({ ground, brand: violet }), s.block)}
					>
						<p {...stylex.attrs(s.eyebrow)}>{ground} ground</p>
						<div {...stylex.attrs(s.row)}>
							<button type="button" {...button()}>
								Save
							</button>
						</div>
						<div {...stylex.attrs(s.listRoom)}>
							<Select
								items={[
									{ value: 'monthly', label: 'Monthly' },
									{ value: 'yearly', label: 'Yearly' },
								]}
								defaultValue="yearly"
								defaultOpen
								modal={false}
							>
								<SelectTrigger aria-label={`Billing on ${ground}`} />
								<SelectContent />
							</Select>
						</div>
					</section>
				)}
			</For>
		</div>
	</div>
)
