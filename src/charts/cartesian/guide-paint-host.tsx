import { untrack } from 'solid-js'

import type { GuideResources, GuideSvgNode } from './guide-resources'

import { guidePaintResource } from './guide-resources'

const escapeAttribute = (value: string | number): string =>
	String(value)
		.replaceAll('&', '&amp;')
		.replaceAll('"', '&quot;')
		.replaceAll('<', '&lt;')

/** Markup for the first paint; the SVG parser restores camel-cased tag and attribute names inside `<svg>`. */
const markupOf = (node: GuideSvgNode): string => {
	const attrs = Object.entries(node.attributes)
		.map(([key, value]) => ` ${key}="${escapeAttribute(value)}"`)
		.join('')
	return `<${node.tag}${attrs}>${(node.children ?? []).map(markupOf).join('')}</${node.tag}>`
}

/**
 * Placed after the chart so its prerender has already resolved the guide geometry.
 * Server and client render the same two elements; their first content is markup Solid neither
 * hydrates nor re-renders, so the imperative `guidePaintResource` owns every later paint.
 */
export function GuidePaintHost(props: {
	readonly initial: GuideResources | undefined
	readonly bind: (update: ReturnType<typeof guidePaintResource>) => void
}) {
	const initial = untrack(() => props.initial)
	const defs = initial?.nodes.map(markupOf).join('') ?? ''
	const css = initial?.css.join('') ?? ''
	return (
		<svg
			aria-hidden="true"
			height={0}
			width={0}
			style={{ position: 'absolute' }}
			ref={(element) => {
				const update = guidePaintResource(element)
				props.bind(update)
				if (initial) update(initial)
			}}
		>
			{/* oxlint-disable-next-line solid/no-innerhtml -- markup serialized from the chart's own guide geometry */}
			<defs innerHTML={defs} />
			{/* oxlint-disable-next-line solid/no-innerhtml -- raw CSS text; textContent would be entity-escaped on the server */}
			<style innerHTML={css} />
		</svg>
	)
}
