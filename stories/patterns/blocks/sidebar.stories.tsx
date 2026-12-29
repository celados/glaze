import type { JSX } from '@solidjs/web'
import type { Meta, StoryObj } from 'storybook-solidjs-vite'

import * as stylex from '@stylexjs/stylex'

import ActionsBadgesExample from '../../../site/src/content/patterns/sidebar/examples/actions-badges'
import AlignedExample from '../../../site/src/content/patterns/sidebar/examples/aligned'
import CalloutsStackedInlinesExample, {
	CalloutsStackedBanners as CalloutsStackedBannersExample,
} from '../../../site/src/content/patterns/sidebar/examples/callouts'
import { sidebarPlayDefaults } from '../../../site/src/content/patterns/sidebar/examples/demo-data'
import SettingsDialogDemo from '../../../site/src/content/patterns/sidebar/examples/dialog'
import HeaderFooterVertical, {
	HeaderFooterHorizontal,
} from '../../../site/src/content/patterns/sidebar/examples/header-footer'
import { IconRailVsPeekDemo } from '../../../site/src/content/patterns/sidebar/examples/icon-rail'
import LayoutsSidebarExample, {
	LayoutsFloating as LayoutsFloatingExample,
	LayoutsInset as LayoutsInsetExample,
} from '../../../site/src/content/patterns/sidebar/examples/layouts'
import NestingExample from '../../../site/src/content/patterns/sidebar/examples/nesting'
import { SidebarPlaygroundDemo } from '../../../site/src/content/patterns/sidebar/examples/playground-demo'
import CollapseOnHover, {
	CollapseOnClick,
} from '../../../site/src/content/patterns/sidebar/examples/resize-collapse-peek'
import { previewStory } from '../../previews/preview-story'
import {
	SidebarInsetProbe,
	type SidebarInsetProbeArgs,
} from '../../previews/sidebar-inset-probe'
import {
	SidebarRowHeightsProbe,
	SidebarRowsProbe,
} from '../../previews/sidebar-rows-probe'
import { SidebarFixture } from './sidebar-fixture'

// The Sidebar pattern (patterns/blocks/sidebar). First the sections of FF's
// Sidebar docs page in its order, each the site's example
// (site/src/content/patterns/sidebar/examples) with the section's other frames
// beside it; then the scenarios the page does not show (sides, static,
// collapsed, peek, the icon rail, two-line rows, row parts, short frames) in a
// 720x480 frame; then the full-page probes the specs drive.
const meta = { title: 'Patterns/Blocks/Sidebar' } satisfies Meta

export default meta

const s = stylex.create({
	// The page's preview stage: FF's frames are full width, 640px here.
	stage: { width: 640, maxWidth: '100%' },
	wide: { width: 720, maxWidth: '100%' },
})

const docs = (render: () => JSX.Element, name: string) =>
	previewStory(() => <div {...stylex.attrs(s.stage)}>{render()}</div>, { name })

const count = (max: 2 | 3, label: string, category: string) => ({
	name: label,
	control: {
		type: 'select' as const,
		labels: { 0: 'None', 1: 'One', 2: 'Two', 3: 'Three' },
	},
	options: max === 3 ? [0, 1, 2, 3] : [0, 1, 2],
	table: { category },
})
const choice = (
	label: string,
	category: string,
	options: Record<string, string>,
) => ({
	name: label,
	control: { type: 'select' as const, labels: options },
	options: Object.keys(options),
	table: { category },
})
const toggle = (label: string, category: string) => ({
	name: label,
	control: 'boolean' as const,
	table: { category },
})

/**
 * The Playground: the sidebar's anatomy top to bottom (Layout, Header,
 * Sections, the two content levels, Footer), each control one of FF's
 * playground rail (`PlayState`).
 */
export const Playground = previewStory<
	Record<string, string | boolean | number>
>(
	(_, args) => (
		<div {...stylex.attrs(s.stage)}>
			<SidebarPlaygroundDemo values={args} />
		</div>
	),
	{
		args: { ...sidebarPlayDefaults },
		argTypes: {
			design: choice('Design', 'Layout', {
				sidebar: 'Sidebar',
				floating: 'Floating',
				inset: 'Inset',
			}),
			collapsedBehavior: choice('Collapsed behavior', 'Layout', {
				none: 'None',
				hover: 'On hover',
				click: 'On click',
			}),
			state: choice('State', 'Layout', {
				opened: 'Opened',
				closed: 'Closed',
				loading: 'Loading',
			}),
			headerPrimary: choice('Primary element', 'Header', {
				dropdown: 'Dropdown',
				logo: 'Brand logo',
				none: 'None',
			}),
			headerStack: choice('Stacking', 'Header', {
				horizontal: 'Horizontal',
				vertical: 'Vertical',
			}),
			headerActions: count(2, 'Header actions', 'Header'),
			sectionsCollapsible: toggle('Collapsible', 'Sections'),
			sectionActions: count(3, 'Section actions', 'Sections'),
			l1Primary: choice('Primary element', 'Content level 1', {
				menu: 'Menu',
				threads: 'Thread',
			}),
			l1Children: toggle('Has children', 'Content level 1'),
			l1Actions: count(3, 'Actions', 'Content level 1'),
			l1Badges: toggle('Badges', 'Content level 1'),
			l2Icon: toggle('Leading icon', 'Content level 2'),
			l2Actions: count(3, 'Actions', 'Content level 2'),
			l2Badges: toggle('Badges', 'Content level 2'),
			footerPrimary: choice('Primary element', 'Footer', {
				dropdown: 'Dropdown',
				none: 'None',
			}),
			footerStack: choice('Stacking', 'Footer', {
				horizontal: 'Horizontal',
				vertical: 'Vertical',
			}),
			footerActions: count(2, 'Footer actions', 'Footer'),
			footerCallout: choice('Callout', 'Footer', {
				none: 'None',
				inline: 'Inline',
				banner: 'Banner',
			}),
			footerCalloutStacked: toggle('Stacked', 'Footer'),
		},
	},
)

/** The Playground with every part on: nested menu rows, actions, a callout. */
export const PlaygroundEverything = previewStory(
	() => (
		<div {...stylex.attrs(s.stage)}>
			<SidebarPlaygroundDemo
				values={{
					design: 'sidebar',
					headerStack: 'horizontal',
					headerActions: '2',
					sectionActions: '3',
					l1Primary: 'menu',
					l1Children: true,
					l1Badges: true,
					l2Actions: '2',
					footerCallout: 'inline',
					footerCalloutStacked: true,
				}}
			/>
		</div>
	),
	{ name: 'Playground: everything on' },
)

/** The Playground while its rows load: skeleton rows in the first section. */
export const PlaygroundLoading = previewStory(
	() => (
		<div {...stylex.attrs(s.stage)}>
			<SidebarPlaygroundDemo values={{ state: 'loading' }} />
		</div>
	),
	{ name: 'Playground: loading' },
)

export const LayoutsSidebar = docs(
	() => <LayoutsSidebarExample />,
	'Layouts: Sidebar',
)
export const LayoutsFloating = docs(
	() => <LayoutsFloatingExample />,
	'Layouts: Floating',
)
export const LayoutsInset = docs(
	() => <LayoutsInsetExample />,
	'Layouts: Inset',
)
export const Nesting = docs(() => <NestingExample />, 'Nesting')
export const ActionsAndBadges = docs(
	() => <ActionsBadgesExample />,
	'Actions & badges',
)
export const HeaderAndFooterVertical = docs(
	() => <HeaderFooterVertical />,
	'Header & footer: Vertical stacking',
)
export const HeaderAndFooterHorizontal = docs(
	() => <HeaderFooterHorizontal />,
	'Header & footer: Horizontal stacking',
)
export const CalloutsStackedInlines = docs(
	() => <CalloutsStackedInlinesExample />,
	'Callouts: Stacked inlines',
)
export const CalloutsStackedBanners = docs(
	() => <CalloutsStackedBannersExample />,
	'Callouts: Stacked banners',
)
export const ResizeCollapsePeekOnHover = docs(
	() => <CollapseOnHover />,
	'Resize, collapse & peek: On hover',
)
export const ResizeCollapsePeekOnClick = docs(
	() => <CollapseOnClick />,
	'Resize, collapse & peek: On click',
)
export const InsideADialog = previewStory(() => <SettingsDialogDemo />, {
	name: 'Inside a dialog',
})
export const NoIconRailVersion = previewStory(
	() => (
		<div {...stylex.attrs(s.wide)}>
			<IconRailVsPeekDemo />
		</div>
	),
	{ name: 'No icon rail version?' },
)
export const FunctionalAndPerfectlyAligned = docs(
	() => <AlignedExample />,
	'Functional and perfectly aligned',
)

const fixture = (mode: string, name?: string): StoryObj =>
	previewStory(() => <SidebarFixture mode={mode} />, { name })

export const Fixture = fixture('default')
export const Floating = fixture('floating')
export const Inset = fixture('inset')
export const Right = fixture('right')
/**
 * The inset variant as a full page, at the provider's `mobileBreakpoint`: at
 * and above it the page is the raised card beside the rail; below it (a phone)
 * the rail is a drawer and the page fills the screen (#340). Resize the
 * viewport across the breakpoint; 900 is a non-standard breakpoint (JS-gated).
 */
export const InsetBreakpoint: StoryObj = {
	name: 'Inset across the breakpoint',
	args: {
		mobileBreakpoint: 1024,
		side: 'left',
	} satisfies SidebarInsetProbeArgs,
	argTypes: {
		mobileBreakpoint: {
			control: { type: 'select' },
			options: [640, 768, 900, 1024, 1280],
		},
		side: { control: { type: 'inline-radio' }, options: ['left', 'right'] },
	},
	parameters: { controls: { disable: false } },
	// URL args arrive as strings.
	render: (args) => {
		const probe = args as SidebarInsetProbeArgs
		return (
			<SidebarInsetProbe
				mobileBreakpoint={Number(probe.mobileBreakpoint)}
				side={probe.side}
			/>
		)
	},
}
export const Static = fixture('static')
export const Collapsed = fixture('collapsed')
export const Peek = fixture('peek')
export const PeekClick = fixture('peek-click')
// `collapsible="icon"`: the rail of row icons (labels in tooltips), at both
// densities and in dark; `IconRailExpanded` starts open with the rail one
// toggle away.
export const IconRail = fixture('icon-collapsed')
export const IconRailCompact: StoryObj = {
	...fixture('icon-collapsed'),
	globals: { size: 'compact' },
}
export const IconRailTooltip = fixture('icon-tooltip')
export const IconRailDark: StoryObj = {
	...fixture('icon-tooltip'),
	globals: { theme: 'dark' },
}
export const IconRailExpanded = fixture('icon')
// `description`: two-line `size="lg"` rows, the header's workspace switcher
// (plan under the name) and the footer's account row (email under the name,
// truncated). On the rail the second line goes and the tooltip is the label.
export const TwoLineRows = fixture('two-line')
export const TwoLineRowsDark: StoryObj = {
	...fixture('two-line'),
	globals: { theme: 'dark' },
}
export const IconRailTwoLine = fixture('icon-two-line')
export const Parts = fixture('parts')
export const Short = fixture('short')
export const ShortPlatform = fixture('short-platform')

/**
 * Navigation rows as an app writes them (icon, isActive, a link through
 * `render`): the current page follows a pick (#278, #280).
 */
export const ProbeRows = previewStory(() => <SidebarRowsProbe />, {
	name: 'Probe: app rows',
})
/** Badges and actions centered on every row height. */
export const ProbeRowHeights = previewStory(() => <SidebarRowHeightsProbe />, {
	name: 'Probe: row heights',
})
