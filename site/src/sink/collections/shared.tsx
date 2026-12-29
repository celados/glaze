// Helpers shared by the collections tiles, ported from vercel-labs/ui
// apps/docs/app/sink/tiles/collections.tsx (@ui-sdk/solid@0.1.0-beta.24,
// Apache-2.0).
import { colors, font, typography } from '@celados/glaze/tokens.stylex'
import * as stylex from '@stylexjs/stylex'
import { createSignal, onSettled, Show } from 'solid-js'

export const clock = (seconds: number) =>
	`${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, '0')}`

export const initialsOf = (name: string) =>
	name
		.split(' ')
		.map((part) => part[0])
		.join('')

export const prefersReducedMotion = () =>
	typeof matchMedia !== 'undefined' &&
	matchMedia('(prefers-reduced-motion: reduce)').matches

/**
 * Whether an element is on screen, so timers only run while someone can see
 * them. Pass the returned `ref` to the element.
 */
export function createInView() {
	const [inView, setInView] = createSignal(false)
	let el: Element | undefined
	onSettled(() => {
		if (!el) return
		const observer = new IntersectionObserver(([entry]) =>
			setInView(entry.isIntersecting),
		)
		observer.observe(el)
		return () => observer.disconnect()
	})
	return {
		inView,
		ref: (node: Element) => {
			el = node
		},
	}
}

/** Shared type roles of the collections tiles. */
export const text = stylex.create({
	stack: {
		display: 'flex',
		flexDirection: 'column',
		gap: 2,
		minWidth: 0,
		lineHeight: 1.3,
	},
	sub: {
		overflow: 'hidden',
		fontSize: typography.fontSize3,
		lineHeight: 1.3,
		color: colors.mutedForeground,
		textOverflow: 'ellipsis',
		whiteSpace: 'nowrap',
	},
	label: {
		fontSize: typography.fontSize3,
		fontVariationSettings: font.semibold,
		lineHeight: 1.3,
		color: colors.mutedForeground,
	},
	mono: {
		fontFamily: font.mono,
		fontSize: typography.fontSize2,
		lineHeight: 1.3,
		fontVariantNumeric: 'tabular-nums',
		whiteSpace: 'nowrap',
		color: colors.mutedForeground,
	},
	ellipsis: {
		minWidth: 0,
		overflow: 'hidden',
		textOverflow: 'ellipsis',
		whiteSpace: 'nowrap',
	},
	title: {
		minWidth: 0,
		overflow: 'hidden',
		fontSize: typography.fontSize5,
		fontVariationSettings: font.semibold,
		lineHeight: 1.3,
		textOverflow: 'ellipsis',
		whiteSpace: 'nowrap',
		color: colors.cardForeground,
	},
	visuallyHidden: {
		position: 'absolute',
		width: 1,
		height: 1,
		overflow: 'hidden',
		clipPath: 'inset(50%)',
		whiteSpace: 'nowrap',
	},
})

const c = stylex.create({
	cover: (art: string, size: string, radius: string) => ({
		position: 'relative',
		flex: 'none',
		display: 'block',
		width: size,
		height: size,
		overflow: 'hidden',
		borderRadius: radius,
		backgroundImage: art,
		boxShadow: 'inset 0 0 0 1px oklch(0 0 0 / 0.08)',
	}),
	type: (fontSize: string) => ({
		position: 'absolute',
		insetInline: '10%',
		bottom: '9%',
		fontFamily: font.sans,
		fontSize,
		fontVariationSettings: font.semibold,
		lineHeight: 1.05,
		color: 'white',
		textWrap: 'balance',
	}),
})

/** Album art and book covers: a gradient block with type, never a photo. */
export function Cover(props: { hue: number; size: number; title?: string }) {
	return (
		<span
			aria-hidden="true"
			{...stylex.attrs(
				c.cover(
					// The record's own hue is content, not a theme color.
					`radial-gradient(circle at 78% 22%, oklch(1 0 0 / 0.28), transparent 42%), linear-gradient(145deg, oklch(0.76 0.11 ${props.hue}), oklch(0.47 0.12 ${props.hue + 38}))`,
					`${props.size}px`,
					`${Math.max(4, props.size / 9)}px`,
				),
			)}
		>
			<Show when={props.title}>
				<span {...stylex.attrs(c.type(`${props.size * 0.15}px`))}>
					{props.title}
				</span>
			</Show>
		</span>
	)
}
