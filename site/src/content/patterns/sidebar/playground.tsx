import type {
	Playground,
	PlaygroundControl,
	PlaygroundValues,
} from '../../types'

import { SidebarPlaygroundDemo } from './examples/playground-demo'

// FF's Sidebar playground (lib/docs/playgrounds/sidebar.tsx, state from
// lib/preset/sidebar-options.ts): the same controls in the same groups,
// driving one app shell. FF's Get code row (a registry preset) has no
// counterpart: the Code tab is the code.

const counts = (max: 2 | 3) => [
	{ value: '0', label: 'None' },
	{ value: '1', label: 'One' },
	{ value: '2', label: 'Two' },
	...(max === 3 ? [{ value: '3', label: 'Three' }] : []),
]

// Threads are leaves: a discussion owns no sub-tree.
const l1CanNest = (values: PlaygroundValues) => values.l1Primary === 'menu'
const l1Children = (values: PlaygroundValues) =>
	l1CanNest(values) && values.l1Children === true
const noCallout = (values: PlaygroundValues) => values.footerCallout === 'none'

const controls: readonly PlaygroundControl[] = [
	{
		key: 'design',
		label: 'Design',
		section: 'Layout',
		options: [
			{ value: 'sidebar', label: 'Sidebar' },
			{ value: 'floating', label: 'Floating' },
			{ value: 'inset', label: 'Inset' },
		],
	},
	{
		key: 'collapsedBehavior',
		label: 'Collapsed behavior',
		options: [
			{ value: 'none', label: 'None' },
			{ value: 'hover', label: 'On hover' },
			{ value: 'click', label: 'On click' },
		],
	},
	{
		key: 'state',
		label: 'State',
		options: [
			{ value: 'opened', label: 'Opened' },
			{ value: 'closed', label: 'Closed' },
			{ value: 'loading', label: 'Loading' },
		],
	},
	{
		key: 'headerPrimary',
		label: 'Primary element',
		section: 'Header',
		options: [
			{ value: 'dropdown', label: 'Dropdown' },
			{ value: 'logo', label: 'Brand logo' },
			{ value: 'none', label: 'None' },
		],
	},
	{
		key: 'headerStack',
		label: 'Stacking',
		options: [
			{ value: 'horizontal', label: 'Horizontal' },
			{ value: 'vertical', label: 'Vertical' },
		],
	},
	{ key: 'headerActions', label: 'Header actions', options: counts(2) },
	{
		key: 'sectionsCollapsible',
		label: 'Collapsible',
		section: 'Sections',
		toggle: true,
	},
	{ key: 'sectionActions', label: 'Section actions', options: counts(3) },
	{
		key: 'l1Primary',
		label: 'Primary element',
		section: 'Content level 1',
		options: [
			{ value: 'menu', label: 'Menu' },
			{ value: 'threads', label: 'Thread' },
		],
	},
	{
		key: 'l1Children',
		label: 'Has children',
		toggle: true,
		disabled: (values) => !l1CanNest(values),
		shows: l1Children,
	},
	{ key: 'l1Actions', label: 'Actions', options: counts(3) },
	{ key: 'l1Badges', label: 'Badges', toggle: true },
	{
		key: 'l2Icon',
		label: 'Leading icon',
		section: 'Content level 2',
		toggle: true,
		disabled: (values) => !l1Children(values),
		shows: (values) => l1Children(values) && values.l2Icon === true,
	},
	{
		key: 'l2Actions',
		label: 'Actions',
		options: counts(3),
		disabled: (values) => !l1Children(values),
	},
	{
		key: 'l2Badges',
		label: 'Badges',
		toggle: true,
		disabled: (values) => !l1Children(values),
		shows: (values) => l1Children(values) && values.l2Badges === true,
	},
	{
		key: 'footerPrimary',
		label: 'Primary element',
		section: 'Footer',
		options: [
			{ value: 'dropdown', label: 'Dropdown' },
			{ value: 'none', label: 'None' },
		],
	},
	{
		key: 'footerStack',
		label: 'Stacking',
		options: [
			{ value: 'horizontal', label: 'Horizontal' },
			{ value: 'vertical', label: 'Vertical' },
		],
	},
	{ key: 'footerActions', label: 'Footer actions', options: counts(2) },
	{
		key: 'footerCallout',
		label: 'Callout',
		options: [
			{ value: 'none', label: 'None' },
			{ value: 'inline', label: 'Inline' },
			{ value: 'banner', label: 'Banner' },
		],
	},
	{
		key: 'footerCalloutStacked',
		label: 'Stacked',
		toggle: true,
		disabled: noCallout,
		shows: (values) =>
			!noCallout(values) && values.footerCalloutStacked === true,
	},
]

// FF's DEFAULT_STATE.
const initial: PlaygroundValues = {
	design: 'inset',
	collapsedBehavior: 'none',
	state: 'opened',
	headerPrimary: 'dropdown',
	headerStack: 'vertical',
	headerActions: '1',
	sectionsCollapsible: true,
	sectionActions: '1',
	l1Primary: 'threads',
	l1Children: false,
	l1Actions: '1',
	l1Badges: false,
	l2Icon: true,
	l2Actions: '1',
	l2Badges: true,
	footerPrimary: 'dropdown',
	footerStack: 'horizontal',
	footerActions: '2',
	footerCallout: 'none',
	footerCalloutStacked: false,
}

/** The shell the values describe, as the parts an app writes. */
function code(values: PlaygroundValues): string {
	const peek =
		values.collapsedBehavior === 'none'
			? ''
			: ` peek="${String(values.collapsedBehavior)}"`
	const closed = values.state === 'closed' ? ' defaultOpen={false}' : ''
	const collapsible = values.sectionsCollapsible ? ' collapsible' : ''
	const header =
		values.headerPrimary === 'none'
			? ''
			: `\n    <SidebarHeader>{/* ${values.headerPrimary === 'logo' ? 'brand logo' : 'workspace menu'}, ${String(values.headerActions)} action(s), ${String(values.headerStack)} */}</SidebarHeader>`
	const rows =
		values.state === 'loading'
			? '            <SidebarMenuSkeleton showIcon />'
			: values.l1Primary === 'threads'
				? `            <SidebarMenuItem>\n              <SidebarMenuButton status="unread" label="Onboarding flow" />${values.l1Badges ? '\n              <SidebarMenuBadge>3</SidebarMenuBadge>' : ''}\n            </SidebarMenuItem>`
				: `            <SidebarMenuItem>\n              <SidebarMenuButton icon={IconHouse} isActive label="Home" />${
						l1Children(values)
							? `\n              <SidebarMenuSub>\n                <SidebarMenuSubItem>\n                  <SidebarMenuSubButton${values.l2Icon ? ' icon={IconFile}' : ''} label="Overview" />${values.l2Badges ? '\n                  <SidebarMenuBadge>2</SidebarMenuBadge>' : ''}\n                </SidebarMenuSubItem>\n              </SidebarMenuSub>`
							: ''
					}\n            </SidebarMenuItem>`
	const footer =
		values.footerPrimary === 'none' && values.footerCallout === 'none'
			? ''
			: `\n    <SidebarFooter>{/* ${values.footerCallout === 'none' ? '' : `${values.footerCalloutStacked ? 'stacked ' : ''}${String(values.footerCallout)} callout, `}user menu, ${String(values.footerActions)} action(s), ${String(values.footerStack)} */}</SidebarFooter>`
	return `import {
  Sidebar, SidebarContent, SidebarFooter, SidebarGroup, SidebarGroupContent,
  SidebarGroupHeader, SidebarGroupLabel, SidebarHeader, SidebarInset,
  SidebarMenu, SidebarMenuBadge, SidebarMenuButton, SidebarMenuItem,
  SidebarMenuSkeleton, SidebarMenuSub, SidebarMenuSubButton,
  SidebarMenuSubItem, SidebarProvider, SidebarTrigger,
} from '~/patterns/blocks/sidebar'

<SidebarProvider${peek}${closed}>
  <Sidebar variant="${String(values.design)}">${header}
    <SidebarContent>
      <SidebarGroup${collapsible}>
        <SidebarGroupHeader>
          <SidebarGroupLabel>${values.l1Primary === 'threads' ? 'Threads' : 'Menu'}</SidebarGroupLabel>
        </SidebarGroupHeader>
        <SidebarGroupContent>
          <SidebarMenu>
${rows}
          </SidebarMenu>
        </SidebarGroupContent>
      </SidebarGroup>
    </SidebarContent>${footer}
  </Sidebar>
  <SidebarInset>
    <SidebarTrigger />
  </SidebarInset>
</SidebarProvider>`
}

const pick = <T,>(items: readonly T[]): T =>
	items[Math.floor(Math.random() * items.length)]!

export const playground = {
	Component: (props) => <SidebarPlaygroundDemo values={props.values} />,
	controls,
	initial,
	code,
	// FF's randomize: every select and switch, weighted toward the opened state.
	shuffle: () => ({
		design: pick(['sidebar', 'floating', 'inset']),
		collapsedBehavior: pick(['none', 'hover', 'click']),
		state: pick(['opened', 'opened', 'opened', 'closed', 'loading']),
		headerPrimary: pick(['dropdown', 'logo', 'none']),
		headerStack: pick(['horizontal', 'vertical']),
		headerActions: pick(['0', '1', '2']),
		sectionsCollapsible: Math.random() > 0.5,
		sectionActions: pick(['0', '1', '2', '3']),
		l1Primary: pick(['menu', 'threads']),
		l1Children: Math.random() > 0.5,
		l1Actions: pick(['0', '1', '2', '3']),
		l1Badges: Math.random() > 0.5,
		l2Icon: Math.random() > 0.5,
		l2Actions: pick(['0', '1', '2', '3']),
		l2Badges: Math.random() > 0.5,
		footerPrimary: pick(['dropdown', 'none']),
		footerStack: pick(['horizontal', 'vertical']),
		footerActions: pick(['0', '1', '2']),
		footerCallout: pick(['none', 'inline', 'banner']),
		footerCalloutStacked: Math.random() > 0.5,
	}),
	// FF's search row over the controls: its panel has more than 8 blocks.
	search: true,
	stage: { padding: 'none' },
} satisfies Playground
