import type { StyleXStyles } from '@stylexjs/stylex'

import * as stylex from '@stylexjs/stylex'

export function span(styles?: StyleXStyles, text?: string) {
	const node = document.createElement('span')
	if (styles) applyStyles(node, styles)
	if (text !== undefined) node.textContent = text
	return node
}
export function applyStyles(node: Element, ...styles: StyleXStyles[]) {
	const props = stylex.props(...styles)
	node.setAttribute('class', props.className ?? '')
	// attrs() in StyleX 0.19 lowercases generated camelCase custom properties in
	// development. DOM setProperty preserves their case and compiler contract.
	if (node instanceof HTMLElement || node instanceof SVGElement) {
		for (const [name, value] of Object.entries(props.style ?? {})) {
			if (value != null) node.style.setProperty(name, String(value))
		}
	}
}
export type Controller<P> = { update: (props: P) => void; dispose: () => void }
