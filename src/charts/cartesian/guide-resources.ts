// Ported from Poggen/fluid-effect-ui (MIT) at faa9e205.
export interface GuideSvgNode {
	readonly tag:
		| 'linearGradient'
		| 'stop'
		| 'pattern'
		| 'path'
		| 'mask'
		| 'rect'
		| 'g'
		| 'clipPath'
	readonly attributes: Readonly<Record<string, string | number>>
	readonly children?: ReadonlyArray<GuideSvgNode>
}
export interface GuideResources {
	readonly nodes: Array<GuideSvgNode>
	readonly css: Array<string>
}

export const guideResourceId = (key: string) =>
	`gc-${Array.from(key, (character) => (character.codePointAt(0) ?? 0).toString(16)).join('-')}`

/** A plot owns one SVG resource element for its guide paints. */
export function guidePaintResource(svg: SVGSVGElement) {
	const document = svg.ownerDocument
	const defs =
		svg.querySelector('defs') ??
		document.createElementNS(svg.namespaceURI, 'defs')
	const style =
		svg.querySelector('style') ??
		document.createElementNS(svg.namespaceURI, 'style')
	svg.append(defs, style)
	let signature = ''
	const create = (node: GuideSvgNode): Element => {
		const element = document.createElementNS(svg.namespaceURI, node.tag)
		for (const [key, value] of Object.entries(node.attributes)) {
			element.setAttribute(key, String(value))
		}
		for (const child of node.children ?? []) element.append(create(child))
		return element
	}
	return (resources: GuideResources): void => {
		const next = JSON.stringify(resources)
		if (next === signature) return
		signature = next
		defs.replaceChildren(...resources.nodes.map(create))
		style.textContent = resources.css.join('')
	}
}
