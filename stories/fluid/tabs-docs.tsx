import * as stylex from '@stylexjs/stylex'
import { createSignal, For } from 'solid-js'

import type { IconComponent } from '../../src/primitives/icon'

import {
	IconClock,
	IconSquareLibrary,
	IconStar,
	IconUsers,
} from '../../src/components/icons'
import { Tabs, TabsList, TabsPanel, TabsTab } from '../../src/components/tabs'
import { colors, font, size } from '../../src/styles/tokens.stylex'
import {
	tabsDocsFrame,
	tabsDocsIcons,
	tabsDocsTabs,
} from '../../verification/fluid/docs-data/tabs'

// The FF Tabs docs page (app/docs/tabs/page.tsx): "Basic", "With
// Icons" and "Active Label", rendered with `<Tabs>` (its subtle root is
// `display: contents`, so the list and panels sit in the column as FF's do).
// The reference cases are the removed FF reference app's docs/tabs.tsx; copy and the fixed frame
// are shared in docs-data/tabs.ts.

const s = stylex.create({
	column: { display: 'flex', flexDirection: 'column', gap: 16, width: '100%' },
	// FF `text-body text-muted-foreground`
	panel: {
		margin: 0,
		fontFamily: font.sans,
		fontSize: size.body,
		lineHeight: 1.5,
		color: colors.mutedForeground,
		paddingInline: 12,
	},
})

// FF's `useIcon` slots, Lucide: the same glyphs the reference draws.
const icons: Record<(typeof tabsDocsIcons)[number]['icon'], IconComponent> = {
	'square-library': IconSquareLibrary,
	clock: IconClock,
	star: IconStar,
	users: IconUsers,
}

function Demo(props: {
	tabs: readonly { label: string; icon?: IconComponent }[]
	activeLabel?: boolean
}) {
	const [selected, setSelected] = createSignal('0')
	return (
		<div style={{ width: `${tabsDocsFrame.width}px` }}>
			<div {...stylex.attrs(s.column)}>
				<Tabs
					activeLabel={props.activeLabel}
					value={selected()}
					onValueChange={(next) => next !== null && setSelected(next)}
				>
					<TabsList aria-label="Library">
						<For each={props.tabs}>
							{(tab, i) => (
								<TabsTab
									value={String(i())}
									icon={tab.icon}
									label={tab.label}
								/>
							)}
						</For>
					</TabsList>
					<For each={props.tabs}>
						{(tab, i) => (
							<TabsPanel value={String(i())}>
								<p {...stylex.attrs(s.panel)}>{tab.label} content goes here.</p>
							</TabsPanel>
						)}
					</For>
				</Tabs>
			</div>
		</div>
	)
}

const withIcons = tabsDocsIcons.map((tab) => ({
	label: tab.label,
	icon: icons[tab.icon],
}))

/** "Basic". */
export function TabsDocsExample() {
	return <Demo tabs={tabsDocsTabs.map((label) => ({ label }))} />
}

/** "With Icons". */
export function TabsWithIconsExample() {
	return <Demo tabs={withIcons} />
}

/** "Active Label": only the selected tab shows its text. */
export function TabsActiveLabelExample() {
	return <Demo tabs={withIcons} activeLabel />
}
