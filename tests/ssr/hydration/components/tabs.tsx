import {
	Tabs,
	TabsList,
	TabsPanel,
	TabsTab,
} from '../../../../src/components/tabs'

export const claim = '[data-slot]'

/*
 * Tabs (UI SDK): the list before the panels, and a bottom tab bar (the panels
 * first), each with a non-first default; and a bottom bar without a default,
 * which UI SDK's server cannot resolve
 * (docs/ui-sdk-migration/upstream/tabs-server-default.issue.md).
 */
export function Fixture() {
	return (
		<>
			<section data-testid="tabs-list-first">
				<Tabs defaultValue="b" variant="underline">
					<TabsList aria-label="List first">
						<TabsTab value="a" label="Alpha tab" />
						<TabsTab value="b" label="Beta tab" />
						<TabsTab value="c" label="Gamma tab" />
					</TabsList>
					<TabsPanel value="a">Alpha panel</TabsPanel>
					<TabsPanel value="b">Beta panel</TabsPanel>
					<TabsPanel value="c">Gamma panel</TabsPanel>
				</Tabs>
			</section>
			<section data-testid="tabs-panels-first">
				<Tabs defaultValue="b">
					<TabsPanel value="a">Alpha screen</TabsPanel>
					<TabsPanel value="b">Beta screen</TabsPanel>
					<TabsPanel value="c">Gamma screen</TabsPanel>
					<TabsList aria-label="Panels first">
						<TabsTab value="a" label="Alpha bar" />
						<TabsTab value="b" label="Beta bar" />
						<TabsTab value="c" label="Gamma bar" />
					</TabsList>
				</Tabs>
			</section>
			<section data-testid="tabs-panels-first-no-default">
				<Tabs>
					<TabsPanel value="a">Alpha bare screen</TabsPanel>
					<TabsPanel value="b">Beta bare screen</TabsPanel>
					<TabsList aria-label="Panels first, no default">
						<TabsTab value="a" label="Alpha bare" />
						<TabsTab value="b" label="Beta bare" />
					</TabsList>
				</Tabs>
			</section>
		</>
	)
}
