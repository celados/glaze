import { IconClock, IconStar, IconUsers } from '@celados/glaze/icons'
import { motion } from '@celados/glaze/motion'
import { attachFluidHover } from '@celados/glaze/motion/fluid-hover'
import { toSolid } from '@celados/glaze/stylex/compose'
import { tabsStyle } from '@celados/glaze/stylex/tabs'
import * as stylex from '@stylexjs/stylex'
import {
	Tabs,
	TabsIndicator,
	TabsList,
	TabsPanel,
	TabsTab,
	TabsTabIcon,
} from '@ui-sdk/solid/tabs'
import { For } from 'solid-js'

import {
	Tabs as GlazeTabs,
	TabsList as GlazeTabsList,
	TabsPanel as GlazeTabsPanel,
	TabsTab as GlazeTabsTab,
} from '../../src/components/tabs'
import { size } from '../../src/styles/tokens.stylex'

// "Composed from the layers": tabs built the way an app builds its own, from
// the public layers only (docs/ui-sdk-migration/utilisation-layer.md): UI
// SDK's parts (`primitives/tabs`, the indicator included) and the look
// (`stylex/tabs`), imported through the package subpaths. The indicator's
// travel, the hover pill and the focus ring are CSS, so no motion module is
// needed. The pre-bound `Tabs` sits beside it; tests/storybook/tabs.spec.ts
// checks that both behave alike (roles, names, selection, the manual
// activation's keyboard, the indicator on the selected tab).

const s = stylex.create({
	column: { display: 'flex', flexDirection: 'column', gap: size.gap },
})

const tabs = [
	{ value: 'recent', label: 'Recent', icon: IconClock },
	{ value: 'starred', label: 'Starred', icon: IconStar },
	{ value: 'shared', label: 'Shared', icon: IconUsers },
] as const

function ComposedTabs(props: { name: string }) {
	const t = tabsStyle()
	return (
		// Glaze's subtle `Tabs` selects on Enter or Space: say so here.
		<Tabs {...t.root()} defaultValue="recent" activation="manual">
			<TabsList
				{...t.list()}
				aria-label={props.name}
				ref={motion((element: HTMLElement) =>
					attachFluidHover(element, {
						rows: '[role="tab"]',
						axis: 'x',
						isItemDisabled: (tab) => tab.hasAttribute('data-selected'),
						highlight: t.highlight(),
					}),
				)}
			>
				<For each={tabs}>
					{(tab) => (
						<TabsTab {...t.tab()} value={tab.value}>
							<TabsTabIcon {...t.icon()}>
								<tab.icon {...t.glyph()} />
							</TabsTabIcon>
							<span {...t.label()}>
								<span aria-hidden="true" {...t.labelReserve()}>
									{tab.label}
								</span>
								<span {...t.labelText()}>{tab.label}</span>
							</span>
						</TabsTab>
					)}
				</For>
				<TabsIndicator {...t.indicator()} />
			</TabsList>
			<For each={tabs}>
				{(tab) => (
					<TabsPanel {...t.panel()} value={tab.value}>
						{props.name}: {tab.label} files
					</TabsPanel>
				)}
			</For>
		</Tabs>
	)
}

function PreBoundTabs(props: { name: string }) {
	return (
		<GlazeTabs defaultValue="recent">
			<GlazeTabsList aria-label={props.name}>
				<For each={tabs}>
					{(tab) => (
						<GlazeTabsTab value={tab.value} label={tab.label} icon={tab.icon} />
					)}
				</For>
			</GlazeTabsList>
			<For each={tabs}>
				{(tab) => (
					<GlazeTabsPanel value={tab.value}>
						{props.name}: {tab.label} files
					</GlazeTabsPanel>
				)}
			</For>
		</GlazeTabs>
	)
}

export function TabsComposed() {
	return (
		<div {...toSolid(stylex.props(s.column))}>
			<div data-key="composed" {...toSolid(stylex.props(s.column))}>
				<ComposedTabs name="Composed" />
			</div>
			<div data-key="pre-bound" {...toSolid(stylex.props(s.column))}>
				<PreBoundTabs name="Pre-bound" />
			</div>
		</div>
	)
}
