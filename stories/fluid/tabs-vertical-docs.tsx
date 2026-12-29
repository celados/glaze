import * as stylex from '@stylexjs/stylex'
import { For } from 'solid-js'

import type { TabsVariant } from '../../src/components/tabs'

import { Tabs, TabsList, TabsPanel, TabsTab } from '../../src/components/tabs'
import { colors, font, size } from '../../src/styles/tokens.stylex'

// Glaze-only (FF has no vertical tabs): `orientation="vertical"` on every
// variant stacks the tabs in a column beside the panels, and the indicator
// runs down the column.

const s = stylex.create({
	column: { display: 'flex', flexDirection: 'column', gap: 32, width: 480 },
	panel: {
		margin: 0,
		fontFamily: font.sans,
		fontSize: size.body,
		lineHeight: 1.5,
		color: colors.mutedForeground,
	},
})

const items = [
	{ value: 'profile', label: 'Profile' },
	{ value: 'billing', label: 'Billing' },
	{ value: 'security', label: 'Security' },
	{ value: 'notifications', label: 'Notifications' },
] as const

function Vertical(props: { variant: TabsVariant }) {
	return (
		<Tabs
			variant={props.variant}
			orientation="vertical"
			defaultValue="profile"
			data-testid={`tabs-vertical-${props.variant}`}
		>
			<TabsList aria-label={`Settings (${props.variant})`}>
				<For each={items}>
					{(item) => <TabsTab value={item.value} label={item.label} />}
				</For>
			</TabsList>
			<For each={items}>
				{(item) => (
					<TabsPanel value={item.value}>
						<p {...stylex.props(s.panel)}>{item.label} settings.</p>
					</TabsPanel>
				)}
			</For>
		</Tabs>
	)
}

/** One vertical Tabs per variant. */
export function TabsVerticalExample(props: { variant?: TabsVariant }) {
	return (
		<div {...stylex.props(s.column)}>
			<For
				each={
					props.variant ? [props.variant] : (['subtle', 'underline'] as const)
				}
			>
				{(variant) => <Vertical variant={variant} />}
			</For>
		</div>
	)
}
