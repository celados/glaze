import { DemoShell } from './demo-parts'

// Layouts: the same shell in each variant. `sidebar` sits flush against the
// page with a hairline, `floating` is a raised card in a gutter, and `inset`
// raises the page instead, beside a borderless rail.

export default function LayoutsSidebar() {
	return <DemoShell variant="sidebar" />
}

export function LayoutsFloating() {
	return <DemoShell variant="floating" />
}

export function LayoutsInset() {
	return <DemoShell variant="inset" />
}
