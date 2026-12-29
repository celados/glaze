import { Tabs, TabsList, TabsPanel, TabsTab } from '@celados/glaze/tabs'

export function PackedLayout() {
	return (
		<section data-testid="packed-layout">
			<div data-testid="tabs-with-list">
				<Tabs defaultValue="one">
					<TabsList aria-label="Packed layout">
						<TabsTab value="one" label="First panel" />
						<TabsTab value="two" label="Second panel" />
					</TabsList>
					<TabsPanel value="one">First content</TabsPanel>
					<TabsPanel value="two">Second content</TabsPanel>
				</Tabs>
			</div>
			<div data-testid="tabs-without-list">
				<Tabs value="one">
					<TabsPanel value="one">Standalone content</TabsPanel>
				</Tabs>
			</div>
		</section>
	)
}
