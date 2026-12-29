import type { JSX } from '@solidjs/web'

import { omit, Show } from 'solid-js'

export type StatusGlyphStatus = 'info' | 'success' | 'warning' | 'error'

type StatusGlyphOwn = {
	status: StatusGlyphStatus
	/** Class of the cut-out mark (its stroke paints in the page color). */
	strokeClass?: string
}

/** Native attributes and handlers land on the `<svg>`. */
export type StatusGlyphProps = Omit<
	JSX.SvgSVGAttributes<SVGSVGElement>,
	keyof StatusGlyphOwn | 'children'
> &
	StatusGlyphOwn

/**
 * Fluid Functionalism's banner status glyphs (registry/default/banner.tsx): the
 * four colored statuses are filled shapes with the mark cut out in the page
 * color, since a solid shape carries the status color at 16-20px far better
 * than a 1.5px outline. Drawn here rather than taken from the icon set so they
 * stay filled. Shared by Banner and Toast; `strokeClass` paints the cut-out.
 * Decorative: it is `aria-hidden`.
 */
export function StatusGlyph(props: StatusGlyphProps) {
	const native = omit(props, 'status', 'strokeClass')
	return (
		<svg viewBox="0 0 24 24" fill="none" {...native} aria-hidden="true">
			<Show
				when={props.status === 'warning'}
				fallback={<circle cx="12" cy="12" r="10.5" fill="currentColor" />}
			>
				<path
					d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z"
					fill="currentColor"
					stroke="currentColor"
					stroke-width="1.5"
					stroke-linejoin="round"
				/>
			</Show>
			<g
				class={props.strokeClass}
				stroke-width="2.25"
				stroke-linecap="round"
				stroke-linejoin="round"
			>
				<Show when={props.status === 'success'}>
					<path d="m8.5 12.25 2.5 2.5 4.5-5" />
				</Show>
				<Show when={props.status === 'warning'}>
					<path d="M12 9.5v3.5M12 17h.01" />
				</Show>
				<Show when={props.status === 'error'}>
					<path d="M12 7.5v5M12 16.5h.01" />
				</Show>
				<Show when={props.status === 'info'}>
					<path d="M12 16.5v-5M12 7.5h.01" />
				</Show>
			</g>
		</svg>
	)
}
