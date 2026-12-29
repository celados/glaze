import source0 from '~/patterns/blocks/sidebar?pattern'

import type { DocPageData } from '../../types'

import ActionsBadges from './examples/actions-badges'
import actionsBadges from './examples/actions-badges.tsx?code'
import Aligned from './examples/aligned'
import aligned from './examples/aligned.tsx?code'
import Callouts from './examples/callouts'
import callouts from './examples/callouts.tsx?code'
import Dialog from './examples/dialog'
import dialog from './examples/dialog.tsx?code'
import HeaderFooter from './examples/header-footer'
import headerFooter from './examples/header-footer.tsx?code'
import IconRail from './examples/icon-rail'
import iconRail from './examples/icon-rail.tsx?code'
import Layouts from './examples/layouts'
import layouts from './examples/layouts.tsx?code'
import Nesting from './examples/nesting'
import nesting from './examples/nesting.tsx?code'
import ResizeCollapsePeek from './examples/resize-collapse-peek'
import resizeCollapsePeek from './examples/resize-collapse-peek.tsx?code'
import { playground } from './playground'

// FF's frames hold whole app shells edge to edge; each shell sets FF's
// SHELL_HEIGHT itself (560px, 640px from 768px up).
const shell = { padding: 'none' } as const
const bare = { padding: 'none' } as const

const page: DocPageData = {
	intro: `A pattern, not a library component: every app's sidebar holds its own rows, groups, header and footer, so you copy it and change it. Its behavior sits on UI SDK and Glaze parts: each collapsible group and sub-menu is UI SDK's Collapsible, the rows' tooltips are Glaze's Tooltip, and below \`mobileBreakpoint\` the sidebar is Glaze's Drawer, which closes when a row is picked and gives focus back to the trigger that opened it. The current row carries \`aria-current="page"\`, and the open state lives in the \`sidebar_state\` cookie.`,
	sections: [
		{ title: 'Playground', playground },
		{
			title: 'Layouts',
			text: '3 layout options: `sidebar` default, `floating` to elevate the sidebar in a higher surface, `inset` to make your content stand out.',
			example: {
				Component: Layouts,
				code: layouts,
				hideHeader: true,
				caption: 'Sidebar',
				stage: shell,
			},
		},
		{
			title: 'Nesting',
			text: '2 levels of nesting, one section level and one parent level.',
			example: { Component: Nesting, code: nesting, stage: shell },
		},
		{
			title: 'Actions & badges',
			text: 'Add badge indicator and up to 3 actions. Actions show on hover so the label keeps maximum readability.',
			example: { Component: ActionsBadges, code: actionsBadges, stage: shell },
		},
		{
			title: 'Header & footer',
			text: 'Stack the header and footer content `vertically` or `horizontally`.',
			example: {
				Component: HeaderFooter,
				code: headerFooter,
				hideHeader: true,
				caption: 'Vertical stacking',
				stage: bare,
			},
		},
		{
			title: 'Callouts',
			text: 'Elevate & promote news using the callout with stackable `Banners` or `Inlines`.',
			example: {
				Component: Callouts,
				code: callouts,
				hideHeader: true,
				caption: 'Stacked inlines',
				stage: bare,
			},
		},
		{
			title: 'Resize, collapse & peek',
			text: 'Drag to resize, click to collapse, or press `[` key. Open sidebar on `click` or `hover`.',
			example: {
				Component: ResizeCollapsePeek,
				code: resizeCollapsePeek,
				hideHeader: true,
				caption: 'On hover',
				stage: bare,
			},
		},
		{
			title: 'Inside a dialog',
			text: 'A settings dialog with the sidebar inside. 3 props make it fit: `collapsible="none"` drops the rail and the drawer, `persist={false}` skips the cookie, and a full height pins it to the dialog\'s height. Below `sm` a Select takes over.',
			example: { Component: Dialog, code: dialog },
		},
		{
			title: 'No icon rail version?',
			text: "Hot take baked into this component: there's no icon-only collapsed mode. On purpose.\n\nIcon rails look tidy in screenshots but fail in use. Six ambiguous glyphs, and you suddenly need to tooltip most of them until you've found the right one.\n\nNesting, section labels and complementary actions are impossible to reflect. It only benefits power users on simple sidebars — and it's your worst way to educate users.\n\nHalf a sidebar is confusing for everybody. Convert yours now.",
			example: {
				Component: IconRail,
				code: iconRail,
				playback: true,
				stage: { padding: 'responsive' },
			},
		},
		{
			title: 'Functional and perfectly aligned',
			text: 'One rhythm everywhere: 24px icon buttons with 16px icons from header to footer.',
			example: { Component: Aligned, code: aligned, stage: shell },
		},
	],
	source: source0,
	api: [
		{
			name: 'SidebarProvider',
			description:
				'Holds the open state, the width, the peek and the shortcut for everything inside it. Native attributes land on its wrapper `<div>`.',
			props: [
				{
					name: 'open',
					type: 'boolean',
					description: 'Controlled open state; pair it with `onOpenChange`.',
				},
				{
					name: 'onOpenChange',
					type: '(open: boolean) => void',
					description:
						'Called when the trigger, the rail or the shortcut toggles the sidebar.',
				},
				{
					name: 'defaultOpen',
					type: 'boolean',
					default: 'true',
					description:
						'The uncontrolled initial state. Read the `sidebar_state` cookie on the server to restore the last visit.',
				},
				{
					name: 'persist',
					type: 'boolean',
					default: 'true',
					description:
						'Writes the desktop state to the `sidebar_state` cookie for 7 days. The drawer state never persists.',
				},
				{
					name: 'peek',
					type: "'none' | 'hover' | 'click'",
					default: "'none'",
					description:
						'What the collapsed edge does: a strip at the edge shows the sidebar as a floating overlay, on hover or on click. Escape or a press outside dismisses it, and a peek never pins the sidebar or writes the cookie.',
				},
				{
					name: 'shortcut',
					type: 'string | null',
					default: "'[' left, ']' right",
					description:
						'A bare-key toggle that follows the side; `null` turns it off. The innermost provider holding focus answers, and a provider outside a focused `data-keyboard-scope` region stands aside.',
				},
				{
					name: 'mobileBreakpoint',
					type: 'number',
					default: '768',
					description:
						'The width in pixels below which the sidebar is a Drawer. Picking a row closes it, and focus returns to the trigger.',
				},
				{
					name: 'width / widthMobile',
					type: 'string',
					default: "'16rem' / '18rem'",
					description:
						'The rail and drawer widths, also set as `--sidebar-width` and `--sidebar-width-mobile`.',
				},
			],
		},
		{
			name: 'Sidebar',
			props: [
				{
					name: 'side',
					type: "'left' | 'right'",
					default: "'left'",
					description:
						"The edge the rail sits on. The default shortcut (`[` or `]`), the trigger's icon, the rail handle and the drawer follow it.",
				},
				{
					name: 'variant',
					type: "'sidebar' | 'floating' | 'inset'",
					default: "'sidebar'",
					description:
						'A transparent rail, a raised floating card, or the inset pairing in which SidebarInset is the card.',
				},
				{
					name: 'collapsible',
					type: "'offcanvas' | 'icon' | 'none'",
					default: "'offcanvas'",
					description:
						"`offcanvas` slides the rail away; `none` is a static column that is always open. `icon` is the icon rail the page's last section argues against.",
				},
				{
					name: 'rail',
					type: 'boolean',
					default: 'true',
					description:
						'The resize and collapse handle: drag to resize (160–360px), click or drag past the minimum to collapse. The trigger and the shortcut still toggle without it.',
				},
				{
					name: 'railTooltipOpen',
					type: 'boolean',
					description:
						"Holds the rail's tooltip open (`true`) or shut (`false`); left out, it follows hover. A drag always hides it.",
				},
				{
					name: 'bordered',
					type: 'boolean',
					default: 'true',
					description: "The `sidebar` variant's border on its inner edge.",
				},
				{
					name: 'SidebarTrigger',
					type: 'part',
					description:
						'A ghost icon button calling `toggleSidebar()`. Its tooltip names the action and shows the shortcut.',
				},
				{
					name: 'SidebarContent viewportStyles',
					type: 'StyleXStyles',
					description:
						'StyleX overrides on the scroll viewport, a Glaze ScrollArea that fades its edge while there is more to scroll.',
				},
			],
		},
		{
			name: 'Sections',
			props: [
				{
					name: 'SidebarGroup collapsible',
					type: 'boolean',
					default: 'false',
					description:
						"Makes the group's label the trigger of a UI SDK Collapsible around its SidebarGroupContent. Hover raises the label's contrast and shows a chevron.",
				},
				{
					name: 'SidebarGroup open / defaultOpen / onOpenChange',
					type: 'boolean · (open: boolean) => void',
					description: 'Control the group, or leave it uncontrolled.',
				},
				{
					name: 'SidebarGroupActions',
					type: 'part',
					description:
						'Clusters 1–3 SidebarGroupAction buttons on the label row. A collapsible label keeps its chevron one gap clear of them.',
				},
				{
					name: 'SidebarGroupLabel / SidebarGroupAction render',
					type: '(props) => JSX.Element',
					description:
						"Renders the part's host element yourself; the props already carry its children.",
				},
			],
		},
		{
			name: 'Content level 1',
			props: [
				{
					name: 'SidebarMenu focusRing',
					type: 'boolean',
					default: 'true',
					description:
						"Draws the keyboard focus ring. Off, keyboard focus moves only the hover fill, for menus whose rows are the whole surface, such as a settings dialog's section list.",
				},
				{
					name: 'SidebarMenu size',
					type: "'default' | 'compact'",
					description:
						"Pins the menu's rows to one step of the size ladder; left out, they follow the surrounding size.",
				},
				{
					name: 'SidebarMenuButton label',
					type: 'string',
					description: "The row's text.",
				},
				{
					name: 'SidebarMenuButton isActive',
					type: 'boolean',
					default: 'false',
					description:
						'Marks the current row: `aria-current="page"`, the active fill and the semibold weight.',
				},
				{
					name: 'SidebarMenuButton icon',
					type: 'IconComponent',
					description:
						"The leading icon; its stroke goes from 1.5 to 2 with the row's state.",
				},
				{
					name: 'SidebarMenuButton status',
					type: "'active' | 'unread' | 'idle'",
					description:
						'Leads with a status dot instead of an icon: `active` and `unread` fill it, `idle` rings it. `unread` adds visually hidden text, and `active` implies `isActive`.',
				},
				{
					name: 'SidebarMenuButton dot',
					type: "'filled' | 'ring'",
					description:
						'A dot that only shows, for when the status words do not fit. It overrides the status dot and is ignored when `icon` is set.',
				},
				{
					name: 'SidebarMenuButton size / variant',
					type: "'default' | 'sm' | 'lg' · 'default' | 'outline'",
					description:
						'The row height (`lg` is a 48px row with a `description` line) and an outline look for rows that stand alone.',
				},
				{
					name: 'SidebarMenuButton render',
					type: '(props) => JSX.Element',
					description:
						"Renders the row's host element yourself, such as a router link; the props already carry its children.",
				},
				{
					name: 'SidebarMenuBadge',
					type: 'part',
					description:
						'A trailing count. It keeps the rightmost slot when the row also has actions.',
				},
				{
					name: 'SidebarMenuAction showOnHover',
					type: 'boolean',
					default: 'false',
					description:
						'Hides the action until the row is hovered or focused. The row reserves its width only while it shows, so the label runs the full width at rest.',
				},
				{
					name: 'SidebarMenuActions',
					type: 'part',
					description:
						'Clusters several actions on a row and counts them, so the row reserves the gutter they need.',
				},
				{
					name: 'SidebarMenuSkeleton showIcon',
					type: 'boolean',
					default: 'false',
					description:
						'A placeholder row while data loads. Its widths are fixed, so the server and the client agree.',
				},
			],
		},
		{
			name: 'Content level 2',
			props: [
				{
					name: 'SidebarMenuSub open',
					type: 'boolean',
					default: 'true',
					description:
						'A UI SDK Collapsible around the sub-tree; wire it to the state of the row that toggles it.',
				},
				{
					name: 'SidebarMenuSubButton',
					type: "{ size: 'sm' | 'md', icon, isActive, render }",
					description:
						"A nested row, 24 or 28px tall, its text at the parent rows' size. It renders an `<a>` unless `render` says otherwise.",
				},
				{
					name: 'SidebarMenuBadge / SidebarMenuAction',
					type: 'part',
					description:
						'Work as at level 1, on the nested row: an action here shows on its own row, not on its siblings or its parent.',
				},
			],
		},
	],
}

export default page
