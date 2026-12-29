import type { JSX } from '@solidjs/web'

import { IconChevronRight } from '@celados/glaze/icons'
import { breadcrumb } from '@celados/glaze/stylex/breadcrumb'

// Stands in for your router's link (`A` from @solidjs/router): any component
// that renders an <a> and passes `class` through takes `link()` as is.
function A(props: { href: string; class?: string; children: JSX.Element }) {
	return (
		<a href={props.href} class={props.class}>
			{props.children}
		</a>
	)
}

export default function BreadcrumbLinks() {
	const b = breadcrumb()
	return (
		<nav aria-label="Breadcrumb" {...b.root()}>
			<ol {...b.list()}>
				<li {...b.item()}>
					<A href="/docs/button" {...b.link()}>
						<span {...b.label()}>Button</span>
						<IconChevronRight aria-hidden="true" {...b.separator()} />
					</A>
				</li>
				<li {...b.item()}>
					<A href="/docs/menu" {...b.link()}>
						<span {...b.label()}>Dropdown</span>
						<IconChevronRight aria-hidden="true" {...b.separator()} />
					</A>
				</li>
				<li {...b.item()}>
					<span aria-current="page" {...b.page()}>
						<span {...b.label()}>Breadcrumb</span>
						<IconChevronRight aria-hidden="true" {...b.separator()} />
					</span>
				</li>
			</ol>
		</nav>
	)
}
