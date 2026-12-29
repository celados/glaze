import type { Meta } from 'storybook-solidjs-vite'

import * as stylex from '@stylexjs/stylex'
import { For } from 'solid-js'

import type { Color } from '../../src/styles/color'

import { Badge } from '../../src/components/badge'
import {
	Banner,
	BannerDescription,
	BannerTitle,
} from '../../src/components/banner'
import { Checkbox } from '../../src/components/checkbox'
import {
	Progress,
	ProgressIndicator,
	ProgressTrack,
} from '../../src/components/progress'
import { Slider } from '../../src/components/slider'
import { Switch } from '../../src/components/switch'
import { Tabs, TabsList, TabsTab } from '../../src/components/tabs'
import * as blue from '../../src/styles/brands/blue.stylex'
import * as violet from '../../src/styles/brands/violet.stylex'
import { statusScaleSystem } from '../../src/styles/status-scale-themes.stylex'
import {
	dangerScale,
	infoScale,
	successScale,
	warningScale,
} from '../../src/styles/status-scales.stylex'
import { danger, info, success, warning } from '../../src/styles/status.stylex'
import { colors, font, size } from '../../src/styles/tokens.stylex'
import { button } from '../../src/stylex/button'

// The status colors (README "Status colors") and the per-component `color`
// (README "Per-component color"). Both stories follow the toolbar's mode.
const meta = { title: 'Foundations/Color' } satisfies Meta

export default meta

const s = stylex.create({
	page: {
		display: 'flex',
		flexDirection: 'column',
		gap: 32,
		padding: 24,
		fontFamily: font.sans,
		fontSize: size.text,
		color: colors.foreground,
	},
	heading: { margin: 0, fontSize: size.subtitle, fontWeight: 600 },
	scale: { display: 'grid', gridTemplateColumns: 'repeat(12, 1fr)', gap: 2 },
	roles: { display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center' },
	chip: {
		boxSizing: 'border-box',
		paddingInline: 10,
		paddingBlock: 4,
		borderRadius: 6,
		borderWidth: 1,
		borderStyle: 'solid',
		fontSize: size.caption,
	},
	row: {
		display: 'flex',
		flexWrap: 'wrap',
		gap: 16,
		alignItems: 'center',
		minHeight: 40,
	},
	label: { width: 96, flexShrink: 0, color: colors.mutedForeground },
	wide: { width: 160 },
	stack: { display: 'flex', flexDirection: 'column', gap: 12 },
	region: { display: 'flex', gap: 8 },
})

const statuses = [
	{ name: 'danger', scale: dangerScale, roles: danger },
	{ name: 'success', scale: successScale, roles: success },
	{ name: 'warning', scale: warningScale, roles: warning },
	{ name: 'info', scale: infoScale, roles: info },
] as const
const steps = [
	'step1',
	'step2',
	'step3',
	'step4',
	'step5',
	'step6',
	'step7',
	'step8',
	'step9',
	'step10',
	'step11',
	'step12',
] as const

/**
 * Each status is a Radix 12-step scale (danger red, success grass, warning
 * amber, info blue) with the brand roles on it. Step 9 of the stock modes is
 * FF's own status color. The scales are opt-in (no component reads them): this
 * story applies the `statusScaleSystem` bundle to read raw steps.
 */
export const StatusScales = () => (
	<div
		data-testid="status-scales"
		{...stylex.attrs(...statusScaleSystem, s.page)}
	>
		<For each={statuses}>
			{(status) => (
				<div {...stylex.attrs(s.stack)}>
					<h3 {...stylex.attrs(s.heading)}>{status.name}</h3>
					<div {...stylex.attrs(s.scale)}>
						<For each={steps}>
							{(step) => (
								<div
									title={step}
									style={{
										height: '32px',
										'background-color': status.scale[step],
									}}
								/>
							)}
						</For>
					</div>
					<div {...stylex.attrs(s.roles)}>
						<span
							{...stylex.attrs(s.chip)}
							style={{
								'background-color': status.roles.primary,
								color: status.roles.primaryForeground,
								'border-color': status.roles.primary,
							}}
						>
							primary
						</span>
						<span
							{...stylex.attrs(s.chip)}
							style={{
								'background-color': status.roles.primaryHover,
								color: status.roles.primaryForeground,
								'border-color': status.roles.primaryHover,
							}}
						>
							primaryHover
						</span>
						<span
							{...stylex.attrs(s.chip)}
							style={{
								'background-color': status.roles.soft,
								color: status.roles.text,
								'border-color': status.roles.border,
							}}
						>
							soft / text / border
						</span>
						<span
							{...stylex.attrs(s.chip)}
							style={{
								'background-color': status.roles.softActive,
								color: status.roles.text,
								'border-color': status.roles.border,
							}}
						>
							softActive
						</span>
					</div>
				</div>
			)}
		</For>
	</div>
)

const accents = [
	['danger', 'danger'],
	['success', 'success'],
	['warning', 'warning'],
	['info', 'info'],
	['gray', 'gray'],
	['violet', violet.system],
] as const satisfies readonly (readonly [string, Color])[]

function Row(props: { name: string; color: Color; highContrast?: boolean }) {
	const color = () => props.color
	return (
		<div data-color={props.name} {...stylex.attrs(s.row)}>
			<span {...stylex.attrs(s.label)}>{props.name}</span>
			<button
				type="button"
				{...button({ color: color(), highContrast: props.highContrast })}
			>
				Save
			</button>
			<button
				type="button"
				{...button({
					variant: 'link',
					color: color(),
					highContrast: props.highContrast,
				})}
			>
				Learn more
			</button>
			<Badge color={props.color} highContrast={props.highContrast}>
				Badge
			</Badge>
			<Badge
				variant="dot"
				color={props.color}
				highContrast={props.highContrast}
			>
				Dot
			</Badge>
			<Checkbox
				label="Check"
				defaultChecked
				color={props.color}
				highContrast={props.highContrast}
			/>
			<Switch
				label="Switch"
				defaultChecked
				color={props.color}
				highContrast={props.highContrast}
			/>
			<div {...stylex.attrs(s.wide)}>
				<Slider
					defaultValue={60}
					aria-label="Slider"
					color={props.color}
					highContrast={props.highContrast}
				/>
			</div>
			<div {...stylex.attrs(s.wide)}>
				<Slider
					variant="track"
					defaultValue={60}
					aria-label="Track slider"
					color={props.color}
					highContrast={props.highContrast}
				/>
			</div>
			<div {...stylex.attrs(s.wide)}>
				<Progress
					value={60}
					color={props.color}
					highContrast={props.highContrast}
					aria-label="Progress"
				>
					<ProgressTrack>
						<ProgressIndicator />
					</ProgressTrack>
				</Progress>
			</div>
			<Tabs
				variant="underline"
				defaultValue="a"
				color={props.color}
				highContrast={props.highContrast}
			>
				<TabsList aria-label="Accent tabs">
					<TabsTab value="a" label="One" />
					<TabsTab value="b" label="Two" />
				</TabsList>
			</Tabs>
		</div>
	)
}

/**
 * One `color` on every accent-capable component: a status name, `'gray'` (ink)
 * or an imported brand bundle (`violet.system`). The last block is
 * `highContrast`.
 */
export const PerComponentColor = () => (
	<div data-testid="per-component-color" {...stylex.attrs(s.page)}>
		<div {...stylex.attrs(s.stack)}>
			<For each={accents}>
				{([name, color]) => <Row name={name} color={color} />}
			</For>
		</div>
		<div {...stylex.attrs(s.stack)}>
			<h3 {...stylex.attrs(s.heading)}>highContrast</h3>
			<For each={accents}>
				{([name, color]) => <Row name={name} color={color} highContrast />}
			</For>
		</div>
		<div {...stylex.attrs(s.stack)}>
			<Banner color="danger">
				<BannerTitle>A banner takes the same color</BannerTitle>
				<BannerDescription>
					Status danger by `color`, soft wash from the scale.
				</BannerDescription>
			</Banner>
			<Banner status="success" contrast="high">
				<BannerTitle>Success, high contrast wash</BannerTitle>
			</Banner>
			<Banner color={violet.system} contrast="high">
				<BannerTitle>A brand bundle</BannerTitle>
			</Banner>
		</div>
	</div>
)

/**
 * An app brand with one ink action beside it: the brand bundle sits on the
 * region, `color="gray"` puts the ink button back. There is no separate ink
 * token.
 */
export const BrandAndInk = () => (
	<div data-testid="brand-and-ink" {...stylex.attrs(...blue.system, s.page)}>
		<div {...stylex.attrs(s.region)}>
			<button type="button" {...button()}>
				Publish
			</button>
			<button type="button" {...button({ color: 'gray' })}>
				Save draft
			</button>
			<button type="button" {...button({ color: 'danger' })}>
				Delete
			</button>
			<button type="button" {...button({ variant: 'secondary' })}>
				Cancel
			</button>
		</div>
	</div>
)
